/** Special functions and unit conversions. Nothing in this file touches the DOM. */

/** Converts degrees to radians. */
export const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

/** Converts radians to degrees. */
export const toDegrees = (radians: number): number => (radians * 180) / Math.PI;

/**
 * Complete elliptic integral of the first kind K(k) for the modulus k in [0, 1], computed with the
 * arithmetic-geometric mean. K(0) = pi / 2, and K grows without bound for k -> 1.
 */
export function completeEllipticK(k: number): number {
  if (!(k >= 0 && k <= 1)) throw new RangeError('The modulus k must lie in [0, 1]');
  if (k === 1) return Infinity;
  let a = 1;
  let b = Math.sqrt(1 - k * k);
  while (Math.abs(a - b) > 1e-15 * a) {
    [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
  }
  return Math.PI / (2 * a);
}
