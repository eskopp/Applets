/**
 * Eindimensionale zeitabhängige und zeitunabhängige Schrödinger-Gleichung mit ħ = m = 1 auf einem Gitter.
 * Stationäre Zustände: Eigenwerte einer symmetrischen Tridiagonalmatrix (Sturm-Bisektion, inverse Iteration).
 * Zeitentwicklung: Crank-Nicolson-Verfahren, unitär. Nichts in dieser Datei greift auf das DOM zu.
 */

export interface Grid {
  /** Anzahl der inneren Gitterpunkte. */
  n: number;
  /** Halbe Breite des Rechengebiets, an den Rändern ist ψ = 0. */
  half: number;
  /** Gitterabstand. */
  h: number;
  x: Float64Array;
}

export function makeGrid(half: number, n: number): Grid {
  const h = (2 * half) / (n + 1);
  const x = new Float64Array(n);
  for (let j = 0; j < n; j += 1) x[j] = -half + (j + 1) * h;
  return { n, half, h, x };
}

export type PotentialId = 'harmonic' | 'infinite' | 'finite' | 'barrier' | 'double' | 'step';

export interface PotentialParams {
  /** Höhe bzw. Tiefe in Energieeinheiten. */
  depth: number;
  /** Breite von Topf oder Barriere. */
  width: number;
}

export const POTENTIALS: readonly { id: PotentialId; label: string; half: number }[] = [
  { id: 'harmonic', label: 'Harmonischer Oszillator V = x²/2', half: 9 },
  { id: 'infinite', label: 'Unendlich hoher Potentialtopf', half: 3 },
  { id: 'finite', label: 'Endlich tiefer Potentialtopf', half: 14 },
  { id: 'barrier', label: 'Rechteckbarriere (Tunneleffekt)', half: 30 },
  { id: 'double', label: 'Doppelmulde', half: 7 },
  { id: 'step', label: 'Potentialstufe', half: 30 },
];

export function potential(id: PotentialId, params: PotentialParams): (x: number) => number {
  switch (id) {
    case 'harmonic':
      return (x) => 0.5 * x * x;
    case 'infinite':
      return () => 0;
    case 'finite':
      return (x) => (Math.abs(x) < params.width / 2 ? -params.depth : 0);
    case 'barrier':
      return (x) => (Math.abs(x) < params.width / 2 ? params.depth : 0);
    case 'double':
      return (x) => 0.25 * (x * x - 4) ** 2;
    case 'step':
      return (x) => (x > 0 ? params.depth : 0);
  }
}

/** Hamilton-Operator H = −½ d²/dx² + V als Tridiagonalmatrix: Diagonale und Nebendiagonale. */
export function hamiltonian(
  grid: Grid,
  v: (x: number) => number,
): { diagonal: Float64Array; off: number } {
  const diagonal = new Float64Array(grid.n);
  const kinetic = 1 / (grid.h * grid.h);
  for (let j = 0; j < grid.n; j += 1) diagonal[j] = kinetic + v(grid.x[j]!);
  return { diagonal, off: -0.5 * kinetic };
}

/** Zahl der Eigenwerte kleiner als `lambda` nach dem Sturmschen Satz für eine symmetrische Tridiagonalmatrix. */
function countBelow(diagonal: Float64Array, off: number, lambda: number): number {
  let count = 0;
  let d = diagonal[0]! - lambda;
  if (d < 0) count += 1;
  for (let j = 1; j < diagonal.length; j += 1) {
    if (d === 0) d = 1e-300;
    d = diagonal[j]! - lambda - (off * off) / d;
    if (d < 0) count += 1;
  }
  return count;
}

export interface Eigenstate {
  energy: number;
  /** Normierte Wellenfunktion, Summe von ψ² h gleich 1. */
  psi: Float64Array;
}

/** Löst (H − σ) y = b für die reelle Tridiagonalmatrix mit der Thomas-Methode, mit Pivotschutz. */
function solveShifted(
  diagonal: Float64Array,
  off: number,
  shift: number,
  rhs: Float64Array,
): Float64Array {
  const n = diagonal.length;
  const c = new Float64Array(n);
  const d = new Float64Array(n);
  const y = new Float64Array(n);
  let pivot = diagonal[0]! - shift;
  if (Math.abs(pivot) < 1e-14) pivot = 1e-14;
  c[0] = off / pivot;
  d[0] = rhs[0]! / pivot;
  for (let j = 1; j < n; j += 1) {
    pivot = diagonal[j]! - shift - off * c[j - 1]!;
    if (Math.abs(pivot) < 1e-14) pivot = 1e-14;
    c[j] = off / pivot;
    d[j] = (rhs[j]! - off * d[j - 1]!) / pivot;
  }
  y[n - 1] = d[n - 1]!;
  for (let j = n - 2; j >= 0; j -= 1) y[j] = d[j]! - c[j]! * y[j + 1]!;
  return y;
}

/** Die niedrigsten `count` Eigenzustände. */
export function lowestStates(grid: Grid, v: (x: number) => number, count: number): Eigenstate[] {
  const { diagonal, off } = hamiltonian(grid, v);
  const n = grid.n;
  let low = Infinity;
  let high = -Infinity;
  for (let j = 0; j < n; j += 1) {
    const radius = 2 * Math.abs(off);
    low = Math.min(low, diagonal[j]! - radius);
    high = Math.max(high, diagonal[j]! + radius);
  }
  const states: Eigenstate[] = [];
  for (let k = 0; k < count; k += 1) {
    let a = low;
    let b = high;
    for (let i = 0; i < 100; i += 1) {
      const mid = 0.5 * (a + b);
      if (countBelow(diagonal, off, mid) > k) b = mid;
      else a = mid;
    }
    const energy = 0.5 * (a + b);
    let psi: Float64Array = new Float64Array(n);
    for (let j = 0; j < n; j += 1) psi[j] = Math.sin((j + 1) * (k + 1) * 0.37) + 0.1;
    for (let iteration = 0; iteration < 6; iteration += 1) {
      psi = solveShifted(diagonal, off, energy + 1e-9 * (1 + Math.abs(energy)), psi);
      for (const previous of states) {
        let overlap = 0;
        for (let j = 0; j < n; j += 1) overlap += psi[j]! * previous.psi[j]!;
        overlap *= grid.h;
        for (let j = 0; j < n; j += 1) psi[j]! -= overlap * previous.psi[j]!;
      }
      let norm = 0;
      for (let j = 0; j < n; j += 1) norm += psi[j]! * psi[j]!;
      norm = Math.sqrt(norm * grid.h);
      for (let j = 0; j < n; j += 1) psi[j]! /= norm;
    }
    // Vorzeichen festlegen: erster deutlicher Ausschlag positiv.
    const first = psi.find((value) => Math.abs(value) > 1e-6 * Math.max(...psi.map(Math.abs)));
    if ((first ?? 1) < 0) psi = psi.map((value) => -value);
    states.push({ energy, psi });
  }
  return states;
}

/** Komplexe Wellenfunktion als getrennte Real- und Imaginärteile. */
export interface Wave {
  re: Float64Array;
  im: Float64Array;
}

export function gaussianPacket(grid: Grid, x0: number, sigma: number, k0: number): Wave {
  const re = new Float64Array(grid.n);
  const im = new Float64Array(grid.n);
  const norm = (2 * Math.PI * sigma * sigma) ** -0.25;
  for (let j = 0; j < grid.n; j += 1) {
    const x = grid.x[j]!;
    const envelope = norm * Math.exp(-((x - x0) ** 2) / (4 * sigma * sigma));
    re[j] = envelope * Math.cos(k0 * x);
    im[j] = envelope * Math.sin(k0 * x);
  }
  return { re, im };
}

export const norm = (wave: Wave, h: number): number => {
  let sum = 0;
  for (let j = 0; j < wave.re.length; j += 1) sum += wave.re[j]! ** 2 + wave.im[j]! ** 2;
  return sum * h;
};

export function density(wave: Wave): Float64Array {
  return wave.re.map((value, j) => value * value + wave.im[j]! * wave.im[j]!);
}

/**
 * Crank-Nicolson: (1 + iΔt H/2) ψ' = (1 − iΔt H/2) ψ. Die Matrix ist tridiagonal und komplex symmetrisch.
 * Gibt einen Schrittfunktor zurück, der `wave` an Ort und Stelle um dt weiterschiebt.
 */
export function crankNicolson(
  grid: Grid,
  v: (x: number) => number,
  dt: number,
): (wave: Wave) => void {
  const { diagonal, off } = hamiltonian(grid, v);
  const n = grid.n;
  // A = 1 + i (dt/2) H: Diagonale (1, a_j), Nebendiagonale (0, b)
  const aIm = new Float64Array(n);
  for (let j = 0; j < n; j += 1) aIm[j] = 0.5 * dt * diagonal[j]!;
  const bIm = 0.5 * dt * off;
  // Vorwärtselimination der konstanten Matrix einmal vorbereiten: c_j = b / pivot_j, pivot komplex.
  const pivotRe = new Float64Array(n);
  const pivotIm = new Float64Array(n);
  const cRe = new Float64Array(n);
  const cIm = new Float64Array(n);
  const divide = (ar: number, ai: number, br: number, bi: number): [number, number] => {
    const d = br * br + bi * bi;
    return [(ar * br + ai * bi) / d, (ai * br - ar * bi) / d];
  };
  pivotRe[0] = 1;
  pivotIm[0] = aIm[0]!;
  [cRe[0], cIm[0]] = divide(0, bIm, pivotRe[0], pivotIm[0]);
  for (let j = 1; j < n; j += 1) {
    // pivot_j = a_j − b · c_{j−1}, mit b = i bIm
    const bcRe = -bIm * cIm[j - 1]!;
    const bcIm = bIm * cRe[j - 1]!;
    pivotRe[j] = 1 - bcRe;
    pivotIm[j] = aIm[j]! - bcIm;
    [cRe[j], cIm[j]] = divide(0, bIm, pivotRe[j]!, pivotIm[j]!);
  }
  const rhsRe = new Float64Array(n);
  const rhsIm = new Float64Array(n);
  const dRe = new Float64Array(n);
  const dIm = new Float64Array(n);
  return (wave) => {
    // rechte Seite (1 − iΔt H/2) ψ
    for (let j = 0; j < n; j += 1) {
      let hRe = diagonal[j]! * wave.re[j]!;
      let hIm = diagonal[j]! * wave.im[j]!;
      if (j > 0) {
        hRe += off * wave.re[j - 1]!;
        hIm += off * wave.im[j - 1]!;
      }
      if (j < n - 1) {
        hRe += off * wave.re[j + 1]!;
        hIm += off * wave.im[j + 1]!;
      }
      // (1 − i dt/2 H) ψ = ψ + (dt/2) H ψ_imag-part-swap
      rhsRe[j] = wave.re[j]! + 0.5 * dt * hIm;
      rhsIm[j] = wave.im[j]! - 0.5 * dt * hRe;
    }
    // Vorwärtselimination
    [dRe[0], dIm[0]] = divide(rhsRe[0]!, rhsIm[0]!, pivotRe[0]!, pivotIm[0]!);
    for (let j = 1; j < n; j += 1) {
      // d_j = (rhs_j − b d_{j−1}) / pivot_j, b = i bIm
      const tRe = rhsRe[j]! + bIm * dIm[j - 1]!;
      const tIm = rhsIm[j]! - bIm * dRe[j - 1]!;
      [dRe[j], dIm[j]] = divide(tRe, tIm, pivotRe[j]!, pivotIm[j]!);
    }
    // Rückwärtseinsetzen
    wave.re[n - 1] = dRe[n - 1]!;
    wave.im[n - 1] = dIm[n - 1]!;
    for (let j = n - 2; j >= 0; j -= 1) {
      const cr = cRe[j]!;
      const ci = cIm[j]!;
      wave.re[j] = dRe[j]! - (cr * wave.re[j + 1]! - ci * wave.im[j + 1]!);
      wave.im[j] = dIm[j]! - (cr * wave.im[j + 1]! + ci * wave.re[j + 1]!);
    }
  };
}

export interface Expectations {
  x: number;
  p: number;
  energy: number;
  /** Standardabweichung des Ortes. */
  sigmaX: number;
}

export function expectations(grid: Grid, v: (x: number) => number, wave: Wave): Expectations {
  const { h, x } = grid;
  let mx = 0;
  let mx2 = 0;
  let mp = 0;
  let me = 0;
  const n = grid.n;
  for (let j = 0; j < n; j += 1) {
    const rho = wave.re[j]! ** 2 + wave.im[j]! ** 2;
    mx += x[j]! * rho * h;
    mx2 += x[j]! ** 2 * rho * h;
    const left = j > 0 ? j - 1 : -1;
    const right = j < n - 1 ? j + 1 : -1;
    const dRe = ((right >= 0 ? wave.re[right]! : 0) - (left >= 0 ? wave.re[left]! : 0)) / (2 * h);
    const dIm = ((right >= 0 ? wave.im[right]! : 0) - (left >= 0 ? wave.im[left]! : 0)) / (2 * h);
    // p = Im(ψ* ψ')
    mp += (wave.re[j]! * dIm - wave.im[j]! * dRe) * h;
    const d2Re =
      ((right >= 0 ? wave.re[right]! : 0) - 2 * wave.re[j]! + (left >= 0 ? wave.re[left]! : 0)) /
      (h * h);
    const d2Im =
      ((right >= 0 ? wave.im[right]! : 0) - 2 * wave.im[j]! + (left >= 0 ? wave.im[left]! : 0)) /
      (h * h);
    me +=
      (wave.re[j]! * (-0.5 * d2Re + v(x[j]!) * wave.re[j]!) +
        wave.im[j]! * (-0.5 * d2Im + v(x[j]!) * wave.im[j]!)) *
      h;
  }
  return { x: mx, p: mp, energy: me, sigmaX: Math.sqrt(Math.max(0, mx2 - mx * mx)) };
}

/** Wahrscheinlichkeit, das Teilchen rechts von `boundary` zu finden. */
export function probabilityRight(grid: Grid, wave: Wave, boundary: number): number {
  let sum = 0;
  for (let j = 0; j < grid.n; j += 1) {
    if (grid.x[j]! > boundary) sum += wave.re[j]! ** 2 + wave.im[j]! ** 2;
  }
  return sum * grid.h;
}

/** Transmissionskoeffizient einer Rechteckbarriere der Höhe v0 und Breite a bei der Energie e (ħ = m = 1). */
export function barrierTransmission(e: number, v0: number, a: number): number {
  if (e <= 0) return 0;
  if (e < v0) {
    const kappa = Math.sqrt(2 * (v0 - e));
    return 1 / (1 + (v0 * v0 * Math.sinh(kappa * a) ** 2) / (4 * e * (v0 - e)));
  }
  if (e === v0) return 1 / (1 + (v0 * a * a) / 2);
  const k2 = Math.sqrt(2 * (e - v0));
  return 1 / (1 + (v0 * v0 * Math.sin(k2 * a) ** 2) / (4 * e * (e - v0)));
}

/** Transmission gemittelt über die Impulsverteilung eines Gaußschen Wellenpakets (k0 > 0, σ_k = 1/(2σ)). */
export function averagedTransmission(k0: number, sigma: number, v0: number, a: number): number {
  const sigmaK = 1 / (2 * sigma);
  let weight = 0;
  let total = 0;
  const steps = 4000;
  for (let i = 0; i <= steps; i += 1) {
    const k = k0 + ((i / steps) * 12 - 6) * sigmaK;
    if (k <= 0) continue;
    const w = Math.exp(-((k - k0) ** 2) / (2 * sigmaK * sigmaK));
    weight += w;
    total += w * barrierTransmission(0.5 * k * k, v0, a);
  }
  return total / weight;
}

/** Eigenenergien des harmonischen Oszillators (ħω = 1). */
export const harmonicEnergy = (n: number): number => n + 0.5;

/** Eigenenergien des unendlich hohen Topfs der Breite w. */
export const infiniteWellEnergy = (n: number, width: number): number =>
  (n * n * Math.PI * Math.PI) / (2 * width * width);
