/**
 * 水素原子の電子波動関数の計算
 * 参考: https://zenn.dev/shittoku_xxx/articles/dc13eb4c060a1c
 */

// 階乗の計算
function factorial(n: number): number {
  if (n <= 1) return 1;
  let result = 1;
  for (let i = 2; i <= n; i++) {
    result *= i;
  }
  return result;
}

// ルジャンドル陪多項式
function associatedLegendre(l: number, m: number, x: number): number {
  const absM = Math.abs(m);

  if (absM > l) return 0;

  // P_l^m(x) の計算
  let pmm = 1.0;
  if (absM > 0) {
    const somx2 = Math.sqrt((1.0 - x) * (1.0 + x));
    let fact = 1.0;
    for (let i = 1; i <= absM; i++) {
      pmm *= -fact * somx2;
      fact += 2.0;
    }
  }

  if (l === absM) {
    return pmm;
  }

  let pmmp1 = x * (2.0 * absM + 1.0) * pmm;

  if (l === absM + 1) {
    return pmmp1;
  }

  let pll = 0.0;
  for (let ll = absM + 2; ll <= l; ll++) {
    pll =
      ((2.0 * ll - 1.0) * x * pmmp1 - (ll + absM - 1.0) * pmm) / (ll - absM);
    pmm = pmmp1;
    pmmp1 = pll;
  }

  return pll;
}

// 球面調和関数（実数版）
function realSphericalHarmonic(
  l: number,
  m: number,
  theta: number,
  phi: number
): number {
  const absM = Math.abs(m);

  // 正規化定数
  const norm = Math.sqrt(
    ((2 * l + 1) * factorial(l - absM)) / (4 * Math.PI * factorial(l + absM))
  );

  const legendre = associatedLegendre(l, absM, Math.cos(theta));

  if (m > 0) {
    return Math.sqrt(2) * norm * legendre * Math.cos(m * phi);
  } else if (m < 0) {
    return Math.sqrt(2) * norm * legendre * Math.sin(absM * phi);
  } else {
    return norm * legendre;
  }
}

// 一般化ラゲール多項式
function generalizedLaguerre(n: number, alpha: number, x: number): number {
  if (n === 0) return 1;
  if (n === 1) return 1 + alpha - x;

  let L0 = 1;
  let L1 = 1 + alpha - x;
  let L = 0;

  for (let i = 2; i <= n; i++) {
    L = ((2 * i - 1 + alpha - x) * L1 - (i - 1 + alpha) * L0) / i;
    L0 = L1;
    L1 = L;
  }

  return L;
}

// ボーア半径（原子単位系では1）
const a0 = 1.0;

/**
 * 水素原子の動径波動関数 R_nl(r)
 * @param n 主量子数 (n >= 1)
 * @param l 方位量子数 (0 <= l < n)
 * @param r 動径座標
 */
function radialWavefunction(n: number, l: number, r: number): number {
  // 正規化定数
  const norm = Math.sqrt(
    ((2 / (n * a0)) ** 3 * factorial(n - l - 1)) / (2 * n * factorial(n + l))
  );

  const rho = (2 * r) / (n * a0);
  const laguerre = generalizedLaguerre(n - l - 1, 2 * l + 1, rho);

  return norm * Math.exp(-rho / 2) * rho ** l * laguerre;
}

/**
 * 水素原子の波動関数 Ψ_nlm(r, θ, φ)
 * @param n 主量子数 (n >= 1)
 * @param l 方位量子数 (0 <= l < n)
 * @param m 磁気量子数 (-l <= m <= l)
 * @param r 動径座標
 * @param theta 極角 (0 <= θ <= π)
 * @param phi 方位角 (0 <= φ < 2π)
 */
export function hydrogenWavefunction(
  n: number,
  l: number,
  m: number,
  r: number,
  theta: number,
  phi: number
): number {
  // 量子数の妥当性チェック
  if (n < 1 || l < 0 || l >= n || Math.abs(m) > l) {
    return 0;
  }

  const R = radialWavefunction(n, l, r);
  const Y = realSphericalHarmonic(l, m, theta, phi);

  return R * Y;
}

/**
 * デカルト座標から極座標への変換
 */
export function cartesianToSpherical(
  x: number,
  y: number,
  z: number
): { r: number; theta: number; phi: number } {
  const r = Math.sqrt(x * x + y * y + z * z);
  const theta = r === 0 ? 0 : Math.acos(z / r);
  const phi = Math.atan2(y, x);

  return { r, theta, phi };
}

/**
 * 複素球面調和関数
 */
function complexSphericalHarmonic(
  l: number,
  m: number,
  theta: number,
  phi: number
): { real: number; imag: number } {
  const absM = Math.abs(m);

  // 正規化定数
  const norm = Math.sqrt(
    ((2 * l + 1) * factorial(l - absM)) / (4 * Math.PI * factorial(l + absM))
  );

  const legendre = associatedLegendre(l, absM, Math.cos(theta));

  // e^(imφ) = cos(mφ) + i*sin(mφ)
  const real = norm * legendre * Math.cos(m * phi);
  const imag = norm * legendre * Math.sin(m * phi);

  return { real, imag };
}

/**
 * 水素原子の波動関数（複素数版）
 */
export function hydrogenWavefunctionComplex(
  n: number,
  l: number,
  m: number,
  r: number,
  theta: number,
  phi: number
): { real: number; imag: number } {
  if (n < 1 || l < 0 || l >= n || Math.abs(m) > l) {
    return { real: 0, imag: 0 };
  }

  const R = radialWavefunction(n, l, r);
  const Y = complexSphericalHarmonic(l, m, theta, phi);

  return {
    real: R * Y.real,
    imag: R * Y.imag,
  };
}

/**
 * 水素原子の確率密度 |Ψ|² をデカルト座標で計算
 */
export function hydrogenProbabilityDensity(
  n: number,
  l: number,
  m: number,
  x: number,
  y: number,
  z: number
): number {
  const { r, theta, phi } = cartesianToSpherical(x, y, z);
  const psi = hydrogenWavefunction(n, l, m, r, theta, phi);
  return psi * psi;
}

/**
 * 水素原子の波動関数の符号/位相情報を含むデータを計算
 * @returns { density, colorValue }
 *   - realBasis: colorValue = 符号 (-1 or 1)
 *   - complexBasis: colorValue = 位相 (0 to 2π)
 */
export function hydrogenWavefunctionWithPhase(
  n: number,
  l: number,
  m: number,
  x: number,
  y: number,
  z: number,
  useComplexBasis: boolean
): { density: number; colorValue: number } {
  const { r, theta, phi } = cartesianToSpherical(x, y, z);

  if (useComplexBasis) {
    // 複素関数基底：位相を計算
    const psi = hydrogenWavefunctionComplex(n, l, m, r, theta, phi);
    const amplitude = Math.sqrt(psi.real * psi.real + psi.imag * psi.imag);
    const density = amplitude * amplitude;

    // 密度が非常に小さい場合は位相を0に固定（数値不安定性を回避）
    let normalizedPhase = 0.5; // デフォルト（位相=0に相当）
    if (amplitude > 1e-10) {
      const phase = Math.atan2(psi.imag, psi.real); // -π to π
      normalizedPhase = (phase + Math.PI) / (2 * Math.PI); // 0 to 1
    }

    return { density, colorValue: normalizedPhase };
  } else {
    // 実関数基底：符号を計算
    const psi = hydrogenWavefunction(n, l, m, r, theta, phi);
    const density = psi * psi;
    const sign = psi >= 0 ? 1 : -1;
    return { density, colorValue: sign };
  }
}
