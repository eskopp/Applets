/**
 * Wasserstoffähnliche Orbitale in atomaren Einheiten (Längen in Bohrschen Radien a0, Kernladung Z = 1).
 * Radialteil R_nl(r) mit verallgemeinerten Laguerre-Polynomen, Winkelteil als reelle Kugelflächenfunktionen.
 * Nichts in dieser Datei greift auf das DOM zu.
 */

export const RYDBERG_ENERGY_EV = 13.605693;
export const BOHR_RADIUS_PM = 52.917721;

const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1));

/** Verallgemeinertes Laguerre-Polynom L_k^alpha(x) über die Dreitermrekursion. */
export function laguerre(k: number, alpha: number, x: number): number {
  if (k === 0) return 1;
  let previous = 1;
  let current = 1 + alpha - x;
  for (let i = 1; i < k; i += 1) {
    const next = ((2 * i + 1 + alpha - x) * current - (i + alpha) * previous) / (i + 1);
    previous = current;
    current = next;
  }
  return current;
}

/** Normierter Radialteil R_nl(r), r in Einheiten von a0, so dass das Integral von r² R² dr gleich 1 ist. */
export function radial(n: number, l: number, r: number): number {
  const rho = (2 * r) / n;
  const norm = Math.sqrt(((2 / n) ** 3 * factorial(n - l - 1)) / (2 * n * factorial(n + l)));
  return norm * Math.exp(-rho / 2) * rho ** l * laguerre(n - l - 1, 2 * l + 1, rho);
}

/** Radiale Aufenthaltsdichte P(r) = r² R², Wahrscheinlichkeit pro a0. */
export const radialDensity = (n: number, l: number, r: number): number =>
  r * r * radial(n, l, r) ** 2;

/** Zugeordnete Legendre-Funktion P_l^m(x) für m >= 0 mit Condon-Shortley-Phase. */
export function legendre(l: number, m: number, x: number): number {
  let pmm = 1;
  if (m > 0) {
    const root = Math.sqrt(Math.max(0, 1 - x * x));
    let factor = 1;
    for (let i = 1; i <= m; i += 1) {
      pmm *= -factor * root;
      factor += 2;
    }
  }
  if (l === m) return pmm;
  let pmmp1 = x * (2 * m + 1) * pmm;
  if (l === m + 1) return pmmp1;
  let result = 0;
  for (let ll = m + 2; ll <= l; ll += 1) {
    result = (x * (2 * ll - 1) * pmmp1 - (ll + m - 1) * pmm) / (ll - m);
    pmm = pmmp1;
    pmmp1 = result;
  }
  return result;
}

/** Reelle Kugelflächenfunktion zu (l, m), m von -l bis l: cos(m phi) für m > 0, sin(|m| phi) für m < 0. */
export function angular(l: number, m: number, cosTheta: number, phi: number): number {
  const mm = Math.abs(m);
  const norm = Math.sqrt(((2 * l + 1) / (4 * Math.PI)) * (factorial(l - mm) / factorial(l + mm)));
  const p = legendre(l, mm, cosTheta);
  if (m === 0) return norm * p;
  const sign = mm % 2 === 0 ? 1 : -1;
  const trig = m > 0 ? Math.cos(mm * phi) : Math.sin(mm * phi);
  return sign * Math.SQRT2 * norm * p * trig;
}

/** Wellenfunktion in Kugelkoordinaten. */
export const wavefunction = (
  n: number,
  l: number,
  m: number,
  r: number,
  cosTheta: number,
  phi: number,
): number => radial(n, l, r) * angular(l, m, cosTheta, phi);

/** Energie in eV: E_n = -13,6057 eV / n². */
export const energyEv = (n: number): number => -RYDBERG_ENERGY_EV / (n * n);

/** Erwartungswert des Abstands in a0: <r> = (3n² - l(l+1)) / 2. */
export const meanRadius = (n: number, l: number): number => (3 * n * n - l * (l + 1)) / 2;

export const radialNodes = (n: number, l: number): number => n - l - 1;

const LETTERS = ['s', 'p', 'd', 'f', 'g', 'h', 'i'];
export const subshellLetter = (l: number): string => LETTERS[l] ?? String(l);

const SHAPES: Record<string, string> = {
  '1,0': 'z',
  '1,1': 'x',
  '1,-1': 'y',
  '2,0': 'z²',
  '2,1': 'xz',
  '2,-1': 'yz',
  '2,2': 'x²−y²',
  '2,-2': 'xy',
  '3,0': 'z³',
  '3,1': 'xz²',
  '3,-1': 'yz²',
  '3,2': 'z(x²−y²)',
  '3,-2': 'xyz',
  '3,3': 'x(x²−3y²)',
  '3,-3': 'y(3x²−y²)',
};

/** Name des reellen Orbitals, z. B. "3d (z²)" oder "2p (x)". */
export function orbitalName(n: number, l: number, m: number): string {
  const shape = SHAPES[`${l},${m}`];
  return shape ? `${n}${subshellLetter(l)} (${shape})` : `${n}${subshellLetter(l)}`;
}

/** Radius in a0, der 99 % der radialen Wahrscheinlichkeit einschließt. */
export function radiusContaining(n: number, l: number, fraction = 0.99): number {
  const limit = n * (2 * n + 10);
  const step = limit / 4000;
  let sum = 0;
  for (let i = 0; i < 4000; i += 1) {
    sum += radialDensity(n, l, (i + 0.5) * step) * step;
    if (sum >= fraction) return (i + 1) * step;
  }
  return limit;
}

/** Zufallszahlen mit festem Startwert, damit Tests und Bilder reproduzierbar sind. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface OrbitalPoint {
  x: number;
  y: number;
  z: number;
  /** +1 oder -1, Vorzeichen der Wellenfunktion an diesem Ort. */
  sign: number;
  r: number;
}

/**
 * Zieht Punkte, die nach |psi|² verteilt sind: der Abstand aus der radialen Verteilung (Umkehrung der
 * Summenfunktion auf einem Gitter), die Richtung per Verwerfungsverfahren aus dem Winkelteil.
 */
export function sampleOrbital(
  n: number,
  l: number,
  m: number,
  count: number,
  random: () => number,
): OrbitalPoint[] {
  const limit = n * (2 * n + 10);
  const cells = 2000;
  const step = limit / cells;
  const cumulative = new Float64Array(cells + 1);
  for (let i = 0; i < cells; i += 1) {
    cumulative[i + 1] = (cumulative[i] ?? 0) + radialDensity(n, l, (i + 0.5) * step) * step;
  }
  const total = cumulative[cells] ?? 1;

  let maxAngular = 0;
  for (let i = 0; i <= 60; i += 1) {
    for (let j = 0; j < 120; j += 1) {
      const value = angular(l, m, -1 + (2 * i) / 60, (j * 2 * Math.PI) / 120) ** 2;
      if (value > maxAngular) maxAngular = value;
    }
  }

  const points: OrbitalPoint[] = [];
  while (points.length < count) {
    const target = random() * total;
    let low = 0;
    let high = cells;
    while (high - low > 1) {
      const mid = (low + high) >> 1;
      if ((cumulative[mid] ?? 0) <= target) low = mid;
      else high = mid;
    }
    const inside = (cumulative[high] ?? 0) - (cumulative[low] ?? 0);
    const r = (low + (inside > 0 ? (target - (cumulative[low] ?? 0)) / inside : 0.5)) * step;

    const cosTheta = -1 + 2 * random();
    const phi = 2 * Math.PI * random();
    const value = angular(l, m, cosTheta, phi);
    if (random() * maxAngular > value * value) continue;
    const sinTheta = Math.sqrt(1 - cosTheta * cosTheta);
    const sign = Math.sign(value * radial(n, l, r)) || 1;
    points.push({
      x: r * sinTheta * Math.cos(phi),
      y: r * sinTheta * Math.sin(phi),
      z: r * cosTheta,
      sign,
      r,
    });
  }
  return points;
}
