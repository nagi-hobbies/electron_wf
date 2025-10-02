import { Canvas } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera } from "@react-three/drei";
import { VolumeCloud } from "@/components/VolumeCloud";
import { useState } from "react";
import * as THREE from "three";

function App() {
  const [threshold, setThreshold] = useState(0.05);
  const [steps, setSteps] = useState(64);
  // logスケール用：スライダー値1で50から開始
  const [densitySlider, setDensitySlider] = useState(2); // 色の濃さ（スライダー表示値：1～）
  const density = 50 * Math.pow(10, densitySlider - 1); // 実際のdensity値（50～）
  // 表示範囲もlogスケール
  const [zoomSlider, setZoomSlider] = useState(1); // 表示範囲（スライダー表示値：1～）
  const zoom = Math.pow(10, zoomSlider); // 実際のzoom値（ボーア半径単位）
  const [rotate, setRotate] = useState(false);

  // 水素原子の量子数（デフォルトは2s軌道）
  const [n, setN] = useState(2);
  const [l, setL] = useState(1);
  const [m, setM] = useState(0);

  // 色分け設定
  const [usePhaseColor, setUsePhaseColor] = useState(true);
  const [useComplexBasis, setUseComplexBasis] = useState(false);

  // 表示設定
  const [showAxes, setShowAxes] = useState(true);
  const [showBoundingBox, setShowBoundingBox] = useState(true);
  const [showTicks, setShowTicks] = useState(true);

  return (
    <div className="w-full h-screen bg-black relative">
      {/* 3Dキャンバス */}
      <Canvas>
        <PerspectiveCamera makeDefault position={[5, 5, 3.5]} />
        <OrbitControls enableDamping dampingFactor={0.05} />

        {/* 環境光 */}
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />

        {/* ボリュームクラウド（座標軸も含む） */}
        <VolumeCloud
          size={2}
          threshold={threshold}
          steps={steps}
          density={density}
          zoom={zoom}
          cloudColor={new THREE.Color(0.9, 0.95, 1.0)}
          rotate={rotate}
          n={n}
          l={l}
          m={m}
          usePhaseColor={usePhaseColor}
          useComplexBasis={useComplexBasis}
          showAxes={showAxes}
          showBoundingBox={showBoundingBox}
          showTicks={showTicks}
        />
      </Canvas>

      {/* コントロールパネル */}
      <div className="absolute top-4 left-4 bg-slate-800/90 backdrop-blur-sm rounded-lg p-6 text-white shadow-xl max-w-xs">
        <h1 className="text-2xl font-bold mb-4 text-blue-300">
          水素原子の電子軌道
        </h1>

        {/* 基底と色分け設定 */}
        <>
          <div className="mb-4 space-y-2 p-4 bg-slate-700/50 rounded-lg">
            <h2 className="text-sm font-semibold text-blue-200">
              波動関数の基底
            </h2>

            {/* 基底選択 */}
            <div className="flex gap-2">
              <button
                onClick={() => setUseComplexBasis(false)}
                className={`flex-1 px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                  !useComplexBasis
                    ? "bg-purple-500 text-white"
                    : "bg-slate-600 text-slate-300 hover:bg-slate-500"
                }`}
              >
                実関数基底
              </button>
              <button
                onClick={() => setUseComplexBasis(true)}
                className={`flex-1 px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                  useComplexBasis
                    ? "bg-purple-500 text-white"
                    : "bg-slate-600 text-slate-300 hover:bg-slate-500"
                }`}
              >
                複素関数基底
              </button>
            </div>

            {/* 色分け説明 */}
            <div className="text-xs text-slate-300 pt-2">
              {useComplexBasis ? (
                <div className="flex items-center gap-2">
                  <span>位相で色分け:</span>
                  <div
                    className="flex-1 h-4 rounded"
                    style={{
                      background:
                        "linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)",
                    }}
                  ></div>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span>符号で色分け:</span>
                  <div className="flex gap-2">
                    <div className="flex items-center gap-1">
                      <div className="w-4 h-4 rounded bg-[rgb(76,153,255)]"></div>
                      <span>正</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-4 h-4 rounded bg-[rgb(255,76,76)]"></div>
                      <span>負</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 色分けON/OFF */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-600">
              <label className="text-xs font-medium">色分け表示</label>
              <button
                onClick={() => setUsePhaseColor(!usePhaseColor)}
                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                  usePhaseColor
                    ? "bg-green-500 hover:bg-green-600 text-white"
                    : "bg-slate-600 hover:bg-slate-500 text-slate-300"
                }`}
              >
                {usePhaseColor ? "ON" : "OFF"}
              </button>
            </div>
          </div>

          <div className="mb-4 space-y-3 p-4 bg-slate-700/50 rounded-lg">
            <h2 className="text-sm font-semibold text-blue-200">量子数</h2>

            {/* 主量子数 n */}
            <div>
              <label className="block text-xs font-medium mb-1">
                主量子数 n: {n}
              </label>
              <input
                type="range"
                min="1"
                max="7"
                step="1"
                value={n}
                onChange={(e) => {
                  const newN = parseInt(e.target.value);
                  setN(newN);
                  // lとmが有効な範囲になるように調整
                  if (l >= newN) setL(newN - 1);
                  if (Math.abs(m) > l) setM(0);
                }}
                className="w-full h-2 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
            </div>

            {/* 方位量子数 l */}
            <div>
              <label className="block text-xs font-medium mb-1">
                方位量子数 l: {l} ({["s", "p", "d", "f", "g", "h", "i"][l] || l}
                )
              </label>
              <input
                type="range"
                min="0"
                max={n - 1}
                step="1"
                value={l}
                onChange={(e) => {
                  const newL = parseInt(e.target.value);
                  setL(newL);
                  // mが有効な範囲になるように調整
                  if (Math.abs(m) > newL) setM(0);
                }}
                className="w-full h-2 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
            </div>

            {/* 磁気量子数 m */}
            <div>
              <label className="block text-xs font-medium mb-1">
                磁気量子数 m: {m}
              </label>
              <input
                type="range"
                min={-l}
                max={l}
                step="1"
                value={m}
                onChange={(e) => setM(parseInt(e.target.value))}
                className="w-full h-2 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
            </div>

            {/* 軌道名表示 */}
            <div className="text-center pt-2">
              <span className="text-lg font-bold text-blue-300">
                {n}
                {["s", "p", "d", "f", "g", "h", "i"][l] || l}
                {l > 0 && ` (m=${m})`}
              </span>
            </div>
          </div>
        </>

        <div className="space-y-4">
          {/* 閾値 */}
          <div>
            <label className="block text-sm font-medium mb-2">
              閾値: {threshold.toFixed(2)}
            </label>
            <input
              type="range"
              min="0"
              max="0.5"
              step="0.01"
              value={threshold}
              onChange={(e) => setThreshold(parseFloat(e.target.value))}
              className="w-full h-2 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
          </div>

          {/* ステップ数 */}
          <div>
            <label className="block text-sm font-medium mb-2">
              レイマーチステップ数: {steps}
            </label>
            <input
              type="range"
              min="32"
              max="128"
              step="8"
              value={steps}
              onChange={(e) => setSteps(parseInt(e.target.value))}
              className="w-full h-2 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
          </div>

          {/* 色の濃さ（logスケール） */}
          <div>
            <label className="block text-sm font-medium mb-2">
              色強調: {densitySlider.toFixed(1)}
            </label>
            <input
              type="range"
              min="1"
              max="5"
              step="0.1"
              value={densitySlider}
              onChange={(e) => setDensitySlider(parseFloat(e.target.value))}
              className="w-full h-2 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
          </div>

          {/* ズーム（表示範囲、logスケール） */}
          <div>
            <label className="block text-sm font-medium mb-2">
              表示範囲: {zoom.toFixed(1)} a₀
            </label>
            <input
              type="range"
              min="0"
              max="2.5"
              step="0.05"
              value={zoomSlider}
              onChange={(e) => setZoomSlider(parseFloat(e.target.value))}
              className="w-full h-2 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
          </div>

          {/* 回転 */}
          <div className="flex items-center justify-between pt-2">
            <label className="text-sm font-medium">自動回転</label>
            <button
              onClick={() => setRotate(!rotate)}
              className={`px-4 py-2 rounded-md font-medium transition-colors ${
                rotate
                  ? "bg-blue-500 hover:bg-blue-600 text-white"
                  : "bg-slate-600 hover:bg-slate-700 text-slate-300"
              }`}
            >
              {rotate ? "ON" : "OFF"}
            </button>
          </div>

          {/* 座標軸表示 */}
          <div className="flex items-center justify-between pt-2">
            <label className="text-sm font-medium">座標軸表示</label>
            <button
              onClick={() => setShowAxes(!showAxes)}
              className={`px-4 py-2 rounded-md font-medium transition-colors ${
                showAxes
                  ? "bg-blue-500 hover:bg-blue-600 text-white"
                  : "bg-slate-600 hover:bg-slate-700 text-slate-300"
              }`}
            >
              {showAxes ? "ON" : "OFF"}
            </button>
          </div>

          {/* 境界ボックス表示 */}
          <div className="flex items-center justify-between pt-2">
            <label className="text-sm font-medium">境界ボックス</label>
            <button
              onClick={() => setShowBoundingBox(!showBoundingBox)}
              className={`px-4 py-2 rounded-md font-medium transition-colors ${
                showBoundingBox
                  ? "bg-blue-500 hover:bg-blue-600 text-white"
                  : "bg-slate-600 hover:bg-slate-700 text-slate-300"
              }`}
            >
              {showBoundingBox ? "ON" : "OFF"}
            </button>
          </div>

          {/* 座標目盛り表示 */}
          <div className="flex items-center justify-between pt-2">
            <label className="text-sm font-medium">座標目盛り</label>
            <button
              onClick={() => setShowTicks(!showTicks)}
              className={`px-4 py-2 rounded-md font-medium transition-colors ${
                showTicks
                  ? "bg-blue-500 hover:bg-blue-600 text-white"
                  : "bg-slate-600 hover:bg-slate-700 text-slate-300"
              }`}
            >
              {showTicks ? "ON" : "OFF"}
            </button>
          </div>
        </div>

        {/* 操作説明 */}
        <div className="mt-6 pt-4 border-t border-slate-600">
          <h2 className="text-sm font-semibold mb-2 text-slate-300">
            操作方法
          </h2>
          <ul className="text-xs text-slate-400 space-y-1">
            <li>• 左ドラッグ: 視点回転</li>
            <li>• 右ドラッグ: パン移動</li>
            <li>• ホイール: ズーム</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default App;
