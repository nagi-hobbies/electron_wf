import { useRef, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Text } from "@react-three/drei";
import { vertexShader, fragmentShader } from "@/shaders/volumeShader";
import { hydrogenWavefunctionWithPhase } from "@/utils/hydrogen";

interface VolumeCloudProps {
  size?: number;
  threshold?: number;
  steps?: number;
  density?: number; // 色の濃さ（n×2を乗算して主量子数による密度差を補正）
  cloudColor?: THREE.Color;
  rotate?: boolean;
  // 水素原子の量子数
  n?: number;
  l?: number;
  m?: number;
  // 色分け設定
  usePhaseColor?: boolean;
  useComplexBasis?: boolean;
  // 表示設定
  showBoundingBox?: boolean;
  showAxes?: boolean;
  showTicks?: boolean;
  zoom?: number; // 表示範囲（ボーア半径単位）
}

export function VolumeCloud({
  size = 2,
  threshold = 0.1,
  steps = 64,
  density = 1.0, // 色の濃さのデフォルト値（n×2が乗算される）
  cloudColor = new THREE.Color(0.9, 0.95, 1.0),
  rotate = true,
  n = 3,
  l = 1,
  m = 0,
  usePhaseColor = true,
  useComplexBasis = false,
  showBoundingBox = false,
  showAxes = true,
  showTicks = true,
  zoom = 50, // 表示範囲（ボーア半径単位）
}: VolumeCloudProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);

  // 3Dテクスチャの生成（RGフォーマット：R=密度, G=色情報）
  const volumeTexture = useMemo(() => {
    const textureSize = 64; // テクスチャの解像度
    const data = new Uint8Array(textureSize * textureSize * textureSize * 2); // RG format

    const tempData: Array<{ density: number; color: number }> = [];

    for (let z = 0; z < textureSize; z++) {
      for (let y = 0; y < textureSize; y++) {
        for (let x = 0; x < textureSize; x++) {
          // 正規化された座標（-1 to 1）
          const nx = (x / textureSize) * 2 - 1;
          const ny = (y / textureSize) * 2 - 1;
          const nz = (z / textureSize) * 2 - 1;

          // 水素原子の波動関数
          // テクスチャ座標 -1~1 を実空間 -zoom~zoom ボーア半径にマッピング
          // 座標変換: Three.js標準座標系 → 右手系（Z軸上向き）
          // (x,y,z) → (x,-z,y) の変換
          const wx = nz * zoom;
          const wy = nx * zoom; // Z → Y（上向き）
          const wz = ny * zoom; // Y → Z（手前向き）

          const result = hydrogenWavefunctionWithPhase(
            n,
            l,
            m,
            wx,
            wy,
            wz,
            useComplexBasis
          );
          const densityValue = result.density;
          const colorValue = result.colorValue;

          tempData.push({ density: densityValue, color: colorValue });
        }
      }
    }

    // テクスチャデータに変換
    // 手動調整：tempDataの生データにdensityパラメータとn×2を乗算して正規化
    // n×2により主量子数による密度差を補正
    for (let i = 0; i < tempData.length; i++) {
      // 生の密度値にdensity係数とn×2を乗算し、0-1にクランプ
      const normalized = Math.min(tempData[i].density * density * (n * 2), 1.0);
      data[i * 2] = Math.floor(normalized * 255); // R: 密度

      // G: 色情報
      let colorByte = 0;
      if (useComplexBasis) {
        // 複素基底：位相 0-1 -> 0-255
        colorByte = Math.floor(tempData[i].color * 255);
      } else {
        // 実関数基底：符号 -1,1 -> 0,255
        colorByte = tempData[i].color > 0 ? 255 : 0;
      }
      data[i * 2 + 1] = colorByte;
    }

    const texture = new THREE.Data3DTexture(
      data,
      textureSize,
      textureSize,
      textureSize
    );
    texture.format = THREE.RGFormat;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.unpackAlignment = 1;
    texture.needsUpdate = true;

    return texture;
  }, [n, l, m, useComplexBasis, density, zoom]);

  // シェーダーマテリアルの作成
  const material = useMemo(() => {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        volumeTexture: { value: volumeTexture },
        threshold: { value: threshold },
        steps: { value: steps },
        cloudColor: { value: cloudColor },
        usePhaseColor: { value: usePhaseColor },
        isComplexBasis: { value: useComplexBasis },
      },
      vertexShader,
      fragmentShader,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      glslVersion: THREE.GLSL3,
    });

    materialRef.current = mat;

    return mat;
  }, [
    volumeTexture,
    threshold,
    steps,
    cloudColor,
    usePhaseColor,
    useComplexBasis,
  ]);

  // ユニフォームの動的更新
  useEffect(() => {
    if (materialRef.current) {
      materialRef.current.uniforms.threshold.value = threshold;
      materialRef.current.uniforms.steps.value = steps;
      materialRef.current.uniforms.cloudColor.value = cloudColor;
      materialRef.current.uniforms.usePhaseColor.value = usePhaseColor;
      materialRef.current.uniforms.isComplexBasis.value = useComplexBasis;
    }
  }, [threshold, steps, cloudColor, usePhaseColor, useComplexBasis]);

  // アニメーション
  useFrame((_, delta) => {
    if (groupRef.current && rotate) {
      groupRef.current.rotation.y += delta * 0.1;
      groupRef.current.rotation.x += delta * 0.05;
    }
  });

  return (
    <group>
      {/* 固定の座標軸（電子雲と一緒に回転しない） */}
      {showAxes && (
        <group>
          {/* X軸（赤）- 原点から右方向 */}
          <primitive
            object={
              new THREE.ArrowHelper(
                new THREE.Vector3(0, 0, 1),
                new THREE.Vector3(0, 0, 0),
                1.25, // 長さを半分に
                0xff3333,
                0.15, // 矢印の太さも半分に
                0.1 // 矢印の長さも半分に
              )
            }
          />
          <Text
            position={[0, 0, 1.4]} // X軸の先端近く
            fontSize={0.3}
            color="#ff3333"
            anchorX="center"
            anchorY="middle"
          >
            X
          </Text>

          {/* Y軸（緑）- 原点から手前方向 */}
          <primitive
            object={
              new THREE.ArrowHelper(
                new THREE.Vector3(1, 0, 0),
                new THREE.Vector3(0, 0, 0),
                1.25, // 長さを半分に
                0x33ff33,
                0.15, // 矢印の太さも半分に
                0.1 // 矢印の長さも半分に
              )
            }
          />
          <Text
            position={[1.4, 0, 0]} // X>0の辺の手前側
            fontSize={0.3}
            color="#33ff33"
            anchorX="center"
            anchorY="middle"
          >
            Y
          </Text>

          {/* Z軸（青）- 原点から上方向 */}
          <primitive
            object={
              new THREE.ArrowHelper(
                new THREE.Vector3(0, 1, 0),
                new THREE.Vector3(0, 0, 0),
                1.25, // 長さを半分に
                0x3333ff,
                0.15, // 矢印の太さも半分に
                0.1 // 矢印の長さも半分に
              )
            }
          />
          <Text
            position={[0.3, 1.4, 0]} // X>0の辺の上側
            fontSize={0.3}
            color="#3333ff"
            anchorX="center"
            anchorY="middle"
          >
            Z
          </Text>
        </group>
      )}

      {/* 電子雲（回転する） */}
      <group ref={groupRef}>
        {/* ボリュームメッシュ */}
        <mesh ref={meshRef} material={material}>
          <boxGeometry args={[size, size, size]} />
        </mesh>

        {/* バウンディングボックス */}
        {showBoundingBox && (
          <lineSegments>
            <edgesGeometry args={[new THREE.BoxGeometry(size, size, size)]} />
            <lineBasicMaterial color="#ffffff" transparent opacity={0.3} />
          </lineSegments>
        )}

        {/* 座標目盛り（X軸のみ、一番手前の辺） */}
        {showTicks &&
          (() => {
            // 目盛り間隔を自動的に決定（zoom値に応じて）
            const getTickInterval = (range: number): number => {
              const intervals = [1, 2, 5, 10, 20, 25, 50, 100];
              const targetTicks = 5; // 片側の目安の目盛り数
              const idealInterval = range / targetTicks;
              return (
                intervals.find((i) => i >= idealInterval) ||
                intervals[intervals.length - 1]
              );
            };

            const tickInterval = getTickInterval(zoom);
            const ticks: number[] = [];

            // -zoom～+zoomの範囲で目盛りを生成
            for (
              let t = -Math.floor(zoom / tickInterval) * tickInterval;
              t <= zoom;
              t += tickInterval
            ) {
              if (Math.abs(t) < 0.01) continue; // 0は除外（原点と重複）
              ticks.push(t);
            }

            const tickSize = 0.08; // 目盛り線の長さ
            const fontSize = 0.15;
            const offset = size / 2; // 立方体の端 = 1.0

            return (
              <group>
                {ticks.map((tick) => {
                  const normalized = (tick / zoom) * offset; // -1～1にマッピング
                  if (Math.abs(normalized) > offset) return null; // 範囲外は除外

                  return (
                    <group key={`tick-${tick}`}>
                      {/* X軸の目盛り（前面の辺、見やすい位置） */}
                      <primitive
                        object={(() => {
                          const geometry = new THREE.BufferGeometry();
                          const positions = new Float32Array([
                            normalized,
                            -offset, // 前面の辺
                            offset,
                            normalized,
                            -offset - tickSize, // 目盛り線を外側に
                            offset,
                          ]);
                          geometry.setAttribute(
                            "position",
                            new THREE.BufferAttribute(positions, 3)
                          );
                          const material = new THREE.LineBasicMaterial({
                            color: 0xffffff,
                            opacity: 0.5,
                            transparent: true,
                          });
                          return new THREE.Line(geometry, material);
                        })()}
                      />
                      <Text
                        position={[
                          normalized,
                          -offset - tickSize * 2.5, // 前面の外側
                          offset,
                        ]}
                        fontSize={fontSize}
                        color="#ffffff"
                        anchorX="center"
                        anchorY="middle"
                        rotation={[0, 0, 0]} // 鏡文字を防ぐ
                      >
                        {tick.toFixed(0)}
                      </Text>
                    </group>
                  );
                })}

                {/* 原点のラベル */}
                <Text
                  position={[0, -offset - tickSize * 2.5, offset]}
                  fontSize={fontSize}
                  color="#ffffff"
                  anchorX="center"
                  anchorY="middle"
                  rotation={[0, 0, 0]} // 鏡文字を防ぐ
                >
                  0
                </Text>
              </group>
            );
          })()}
      </group>
    </group>
  );
}
