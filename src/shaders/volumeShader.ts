/**
 * ボリュームレンダリング用のカスタムシェーダー
 */

export const vertexShader = `
out vec3 vOrigin;
out vec3 vDirection;

void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vOrigin = vec3(inverse(modelMatrix) * vec4(cameraPosition, 1.0));
  vDirection = position - vOrigin;
  gl_Position = projectionMatrix * mvPosition;
}
`;

export const fragmentShader = `
uniform highp sampler3D volumeTexture;
uniform float threshold;
uniform float steps;
uniform vec3 cloudColor;
uniform bool usePhaseColor;
uniform bool isComplexBasis;

in vec3 vOrigin;
in vec3 vDirection;

out vec4 fragColor;

// 位相から色への変換（HSVのHueを使用）
vec3 phaseToColor(float phase) {
  // phase: 0 to 1
  float h = phase * 6.0; // 0 to 6
  float x = 1.0 - abs(mod(h, 2.0) - 1.0);

  vec3 color;
  if (h < 1.0) {
    color = vec3(1.0, x, 0.0);
  } else if (h < 2.0) {
    color = vec3(x, 1.0, 0.0);
  } else if (h < 3.0) {
    color = vec3(0.0, 1.0, x);
  } else if (h < 4.0) {
    color = vec3(0.0, x, 1.0);
  } else if (h < 5.0) {
    color = vec3(x, 0.0, 1.0);
  } else {
    color = vec3(1.0, 0.0, x);
  }

  return color;
}

// 符号から色への変換
vec3 signToColor(float sign) {
  // 正: 青系、負: 赤系
  if (sign > 0.0) {
    return vec3(0.3, 0.6, 1.0); // 青
  } else {
    return vec3(1.0, 0.3, 0.3); // 赤
  }
}

vec2 rayBoxIntersection(vec3 origin, vec3 direction, vec3 boxMin, vec3 boxMax) {
  vec3 invDir = 1.0 / direction;
  vec3 tMin = (boxMin - origin) * invDir;
  vec3 tMax = (boxMax - origin) * invDir;

  vec3 t1 = min(tMin, tMax);
  vec3 t2 = max(tMin, tMax);

  float tNear = max(max(t1.x, t1.y), t1.z);
  float tFar = min(min(t2.x, t2.y), t2.z);

  return vec2(tNear, tFar);
}

void main() {
  vec3 rayDirection = normalize(vDirection);

  // レイとボックスの交差判定
  vec3 boxMin = vec3(-1.0);
  vec3 boxMax = vec3(1.0);
  vec2 intersection = rayBoxIntersection(vOrigin, rayDirection, boxMin, boxMax);

  if (intersection.x > intersection.y || intersection.y < 0.0) {
    discard;
  }

  float start = max(intersection.x, 0.0);
  float end = intersection.y;

  // レイマーチング
  float stepSize = (end - start) / steps;
  vec3 currentPos = vOrigin + rayDirection * start;
  vec3 step = rayDirection * stepSize;

  vec4 accumulatedColor = vec4(0.0);

  int maxSteps = int(steps);
  for (int i = 0; i < maxSteps; i++) {
    if (accumulatedColor.a >= 0.95) break;

    // テクスチャ座標を0-1の範囲に変換
    vec3 texCoord = (currentPos + 1.0) * 0.5;

    // ボリュームテクスチャからサンプリング
    vec2 texData = texture(volumeTexture, texCoord).rg;
    float densityValue = texData.r;
    float colorValue = texData.g; // 符号(-1,1)または位相(0,1)

    // 立方体の境界付近をスムーズにフェードアウト
    vec3 boxDist = abs(currentPos);
    float maxBoxDist = max(max(boxDist.x, boxDist.y), boxDist.z);
    float edgeFade = 1.0 - smoothstep(0.85, 1.0, maxBoxDist);
    densityValue *= edgeFade;

    if (densityValue > threshold) {
      // より透明にして内部構造を見えやすくする
      float alpha = (densityValue - threshold) * 0.05;
      alpha = clamp(alpha, 0.0, 0.5); // 最大でも50%の不透明度

      vec3 color;

      if (usePhaseColor) {
        if (isComplexBasis) {
          // 複素基底：位相で色分け
          color = phaseToColor(colorValue);
        } else {
          // 実関数基底：符号で色分け
          color = signToColor(colorValue);
        }

        // ライティング効果（簡易的な）
        float lighting = 0.7 + 0.3 * densityValue;
        color *= lighting;
      } else {
        // 従来の単色表示
        color = cloudColor;
        float lighting = 0.5 + 0.5 * densityValue;
        color *= lighting;
      }

      // アルファブレンディング
      accumulatedColor.rgb += (1.0 - accumulatedColor.a) * alpha * color;
      accumulatedColor.a += (1.0 - accumulatedColor.a) * alpha;
    }

    currentPos += step;
  }

  if (accumulatedColor.a < 0.01) {
    discard;
  }

  fragColor = accumulatedColor;
}
`;
