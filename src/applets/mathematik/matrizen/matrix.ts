/** 2×2-Matrizen als lineare Abbildungen der Ebene. Nichts in dieser Datei greift auf das DOM zu. */

export type Matrix = readonly [readonly [number, number], readonly [number, number]];
export type Vec = readonly [number, number];

export const IDENTITY: Matrix = [
  [1, 0],
  [0, 1],
];

export const determinant = (m: Matrix): number => m[0][0] * m[1][1] - m[0][1] * m[1][0];
export const trace = (m: Matrix): number => m[0][0] + m[1][1];

export const multiply = (a: Matrix, b: Matrix): Matrix => [
  [a[0][0] * b[0][0] + a[0][1] * b[1][0], a[0][0] * b[0][1] + a[0][1] * b[1][1]],
  [a[1][0] * b[0][0] + a[1][1] * b[1][0], a[1][0] * b[0][1] + a[1][1] * b[1][1]],
];

export const apply = (m: Matrix, v: Vec): Vec => [
  m[0][0] * v[0] + m[0][1] * v[1],
  m[1][0] * v[0] + m[1][1] * v[1],
];

export function inverse(m: Matrix): Matrix | null {
  const d = determinant(m);
  if (Math.abs(d) < 1e-12) return null;
  return [
    [m[1][1] / d, -m[0][1] / d],
    [-m[1][0] / d, m[0][0] / d],
  ];
}

/** Rang 0, 1 oder 2. */
export function rank(m: Matrix, tolerance = 1e-9): number {
  if (Math.abs(determinant(m)) > tolerance) return 2;
  return m.flat().some((x) => Math.abs(x) > tolerance) ? 1 : 0;
}

export interface Eigen {
  /** Reelle Eigenwerte, oder bei komplexen Eigenwerten Real- und Imaginärteil. */
  kind: 'reell' | 'komplex';
  values: [number, number];
  /** Imaginärteil des Eigenwertpaars bei kind = 'komplex'. */
  imaginary: number;
  /** Zu jedem reellen Eigenwert ein normierter Eigenvektor, leer bei komplexen. */
  vectors: Vec[];
  /** Zahl der linear unabhängigen Eigenvektoren (0, 1 oder 2), bei Doppelwert und Scherung 1. */
  independent: number;
}

function eigenvectorFor(m: Matrix, lambda: number): Vec {
  const a = m[0][0] - lambda;
  const b = m[0][1];
  const c = m[1][0];
  const d = m[1][1] - lambda;
  let v: Vec;
  if (Math.abs(b) > 1e-12 || Math.abs(a) > 1e-12) v = [-b, a];
  else if (Math.abs(d) > 1e-12 || Math.abs(c) > 1e-12) v = [d, -c];
  else v = [1, 0];
  if (v[0] === 0 && v[1] === 0) v = [1, 0];
  const length = Math.hypot(v[0], v[1]);
  return [v[0] / length, v[1] / length];
}

export function eigen(m: Matrix): Eigen {
  const half = trace(m) / 2;
  const discriminant = half * half - determinant(m);
  if (discriminant < -1e-12) {
    return {
      kind: 'komplex',
      values: [half, half],
      imaginary: Math.sqrt(-discriminant),
      vectors: [],
      independent: 0,
    };
  }
  const root = Math.sqrt(Math.max(0, discriminant));
  const values: [number, number] = [half - root, half + root];
  if (root < 1e-9) {
    const scalar =
      Math.abs(m[0][1]) < 1e-9 && Math.abs(m[1][0]) < 1e-9 && Math.abs(m[0][0] - m[1][1]) < 1e-9;
    return {
      kind: 'reell',
      values,
      imaginary: 0,
      vectors: scalar
        ? [
            [1, 0],
            [0, 1],
          ]
        : [eigenvectorFor(m, values[0])],
      independent: scalar ? 2 : 1,
    };
  }
  return {
    kind: 'reell',
    values,
    imaginary: 0,
    vectors: [eigenvectorFor(m, values[0]), eigenvectorFor(m, values[1])],
    independent: 2,
  };
}

/** Fläche des Parallelogramms, das die Bilder der Einheitsvektoren aufspannen (Schnürsenkelformel). */
export function imageArea(m: Matrix): number {
  const corners: Vec[] = [[0, 0], apply(m, [1, 0]), apply(m, [1, 1]), apply(m, [0, 1])];
  let sum = 0;
  for (let i = 0; i < 4; i += 1) {
    const p = corners[i]!;
    const q = corners[(i + 1) % 4]!;
    sum += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(sum) / 2;
}

export const rotation = (degrees: number): Matrix => {
  const t = (degrees * Math.PI) / 180;
  return [
    [Math.cos(t), -Math.sin(t)],
    [Math.sin(t), Math.cos(t)],
  ];
};

export const PRESETS: readonly { id: string; label: string; matrix: Matrix }[] = [
  { id: 'identity', label: 'Einheitsmatrix', matrix: IDENTITY },
  { id: 'rot30', label: 'Drehung um 30°', matrix: rotation(30) },
  { id: 'rot90', label: 'Drehung um 90°', matrix: rotation(90) },
  {
    id: 'scale',
    label: 'Streckung (2, 0,5)',
    matrix: [
      [2, 0],
      [0, 0.5],
    ],
  },
  {
    id: 'shear',
    label: 'Scherung',
    matrix: [
      [1, 1],
      [0, 1],
    ],
  },
  {
    id: 'reflect',
    label: 'Spiegelung an der x-Achse',
    matrix: [
      [1, 0],
      [0, -1],
    ],
  },
  {
    id: 'project',
    label: 'Projektion auf die x-Achse',
    matrix: [
      [1, 0],
      [0, 0],
    ],
  },
  {
    id: 'symmetric',
    label: 'Symmetrische Matrix',
    matrix: [
      [2, 1],
      [1, 2],
    ],
  },
  {
    id: 'singular',
    label: 'Singuläre Matrix',
    matrix: [
      [1, 2],
      [0.5, 1],
    ],
  },
];
