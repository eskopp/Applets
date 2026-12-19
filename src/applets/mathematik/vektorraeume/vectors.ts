/** Lineare Unabhängigkeit, Rang, Koordinaten und Abhängigkeitsrelation für Vektoren im R³. */

export type V3 = readonly [number, number, number];

const EPSILON = 1e-9;

/** Zeilenreduzierte Form einer Matrix (Zeilen als Arrays), liefert Pivotspalten. */
export function rref(rows: number[][]): { matrix: number[][]; pivots: number[] } {
  const matrix = rows.map((row) => [...row]);
  const pivots: number[] = [];
  const columns = matrix[0]?.length ?? 0;
  let row = 0;
  for (let col = 0; col < columns && row < matrix.length; col += 1) {
    let best = row;
    for (let r = row + 1; r < matrix.length; r += 1) {
      if (Math.abs(matrix[r]![col]!) > Math.abs(matrix[best]![col]!)) best = r;
    }
    if (Math.abs(matrix[best]![col]!) < EPSILON) continue;
    [matrix[row], matrix[best]] = [matrix[best]!, matrix[row]!];
    const pivot = matrix[row]![col]!;
    matrix[row] = matrix[row]!.map((x) => x / pivot);
    for (let r = 0; r < matrix.length; r += 1) {
      if (r === row) continue;
      const factor = matrix[r]![col]!;
      if (factor !== 0) matrix[r] = matrix[r]!.map((x, c) => x - factor * matrix[row]![c]!);
    }
    pivots.push(col);
    row += 1;
  }
  return { matrix, pivots };
}

/** Die Vektoren als Spalten einer 3×n-Matrix. */
const columnsToRows = (vectors: readonly V3[]): number[][] =>
  [0, 1, 2].map((i) => vectors.map((v) => v[i]!));

export const rank = (vectors: readonly V3[]): number =>
  vectors.length === 0 ? 0 : rref(columnsToRows(vectors)).pivots.length;

export const isIndependent = (vectors: readonly V3[]): boolean => rank(vectors) === vectors.length;

/** Ob die Vektoren den ganzen R³ aufspannen und eine Basis sind (drei unabhängige Vektoren). */
export const isBasis = (vectors: readonly V3[]): boolean =>
  vectors.length === 3 && rank(vectors) === 3;

export function determinant3(a: V3, b: V3, c: V3): number {
  return (
    a[0] * (b[1] * c[2] - b[2] * c[1]) -
    b[0] * (a[1] * c[2] - a[2] * c[1]) +
    c[0] * (a[1] * b[2] - a[2] * b[1])
  );
}

/**
 * Eine nichttriviale Abhängigkeitsrelation c₁v₁ + … + cₙvₙ = 0 als Koeffizientenliste, oder null bei Unabhängigkeit.
 * Der Koeffizient der letzten freien Spalte ist 1.
 */
export function dependency(vectors: readonly V3[]): number[] | null {
  if (vectors.length === 0) return null;
  const { matrix, pivots } = rref(columnsToRows(vectors));
  const free = vectors.map((_, index) => index).filter((index) => !pivots.includes(index));
  if (free.length === 0) return null;
  const target = free[free.length - 1]!;
  const coefficients = new Array<number>(vectors.length).fill(0);
  coefficients[target] = 1;
  pivots.forEach((col, row) => {
    coefficients[col] = -matrix[row]![target]!;
  });
  return coefficients;
}

/**
 * Koordinaten von w bezüglich der (unabhängigen) Vektoren, oder null, wenn w nicht in der linearen Hülle liegt
 * oder die Vektoren abhängig sind.
 */
export function coordinates(vectors: readonly V3[], w: V3): number[] | null {
  if (vectors.length === 0 || !isIndependent(vectors)) return null;
  const augmented = [0, 1, 2].map((i) => [...vectors.map((v) => v[i]!), w[i]!]);
  const { matrix, pivots } = rref(augmented);
  if (pivots.includes(vectors.length)) return null;
  const result = new Array<number>(vectors.length).fill(0);
  pivots.forEach((col, row) => {
    result[col] = matrix[row]![vectors.length]!;
  });
  return result;
}

export const combine = (vectors: readonly V3[], coefficients: readonly number[]): V3 => [
  vectors.reduce((s, v, i) => s + (coefficients[i] ?? 0) * v[0], 0),
  vectors.reduce((s, v, i) => s + (coefficients[i] ?? 0) * v[1], 0),
  vectors.reduce((s, v, i) => s + (coefficients[i] ?? 0) * v[2], 0),
];

/** Liest "1 0 0", "1; 0; 0" oder "1,5 0 -2" als Vektor, sonst null. Das Komma ist das Dezimalzeichen. */
export function parseVector(text: string): V3 | null {
  const parts = text
    .trim()
    .replace(/,/g, '.')
    .split(/[;\s]+/)
    .filter(Boolean);
  if (parts.length !== 3) return null;
  const numbers = parts.map(Number);
  if (numbers.some((n) => !Number.isFinite(n))) return null;
  return [numbers[0]!, numbers[1]!, numbers[2]!];
}
