/** Numerische Analyse einer Funktion f: Ableitung, Nullstellen, Extrema, Integral. Nichts hier greift auf das DOM zu. */

export type Fn = (x: number) => number;

/** Zentraler Differenzenquotient mit Schrittweite h. */
export function derivative(f: Fn, x: number, h = 1e-5 * Math.max(1, Math.abs(x))): number {
  return (f(x + h) - f(x - h)) / (2 * h);
}

/** Bisektion auf [a, b] bei Vorzeichenwechsel, sonst null. */
export function bisect(f: Fn, a: number, b: number, iterations = 80): number | null {
  let fa = f(a);
  const fb = f(b);
  if (!Number.isFinite(fa) || !Number.isFinite(fb) || fa * fb > 0) return null;
  let lo = a;
  let hi = b;
  for (let i = 0; i < iterations; i += 1) {
    const mid = 0.5 * (lo + hi);
    const fm = f(mid);
    if (fm === 0) return mid;
    if (fa * fm < 0) hi = mid;
    else {
      lo = mid;
      fa = fm;
    }
  }
  return 0.5 * (lo + hi);
}

/** Nullstellen im Intervall: Vorzeichenwechsel auf einem feinen Gitter, Polstellen werden verworfen. */
export function roots(f: Fn, from: number, to: number, samples = 2000): number[] {
  const found: number[] = [];
  const step = (to - from) / samples;
  let previousX = from;
  let previousY = f(from);
  for (let i = 1; i <= samples; i += 1) {
    const x = from + i * step;
    const y = f(x);
    if (Number.isFinite(previousY) && Number.isFinite(y)) {
      if (y === 0) found.push(x);
      else if (previousY * y < 0) {
        const root = bisect(f, previousX, x);
        if (
          root !== null &&
          Math.abs(f(root)) < 1e-6 * Math.max(1, Math.abs(previousY), Math.abs(y))
        )
          found.push(root);
      }
    }
    previousX = x;
    previousY = y;
  }
  return found.filter(
    (value, index) => index === 0 || Math.abs(value - (found[index - 1] ?? 0)) > 1e-9,
  );
}

export interface Extremum {
  x: number;
  y: number;
  kind: 'Maximum' | 'Minimum';
}

/** Lokale Extrema über die Vorzeichenwechsel der numerischen Ableitung. */
export function extrema(f: Fn, from: number, to: number, samples = 2000): Extremum[] {
  const slope: Fn = (x) => derivative(f, x);
  const step = (to - from) / samples;
  const result: Extremum[] = [];
  let previousX = from;
  let previousS = slope(from);
  for (let i = 1; i <= samples; i += 1) {
    const x = from + i * step;
    const s = slope(x);
    if (
      Number.isFinite(previousS) &&
      Number.isFinite(s) &&
      ((previousS > 0 && s <= 0) || (previousS < 0 && s >= 0))
    ) {
      const location = bisect(slope, previousX, x);
      if (location !== null) {
        const y = f(location);
        if (
          Number.isFinite(y) &&
          Math.abs(slope(location - step)) < 1e6 &&
          Math.abs(slope(location + step)) < 1e6
        ) {
          result.push({ x: location, y, kind: previousS > 0 ? 'Maximum' : 'Minimum' });
        }
      }
    }
    previousX = x;
    previousS = s;
  }
  return result;
}

/** Simpson-Regel mit n (gerade) Teilintervallen. */
export function integrate(f: Fn, a: number, b: number, n = 2000): number {
  const count = n % 2 === 0 ? n : n + 1;
  const h = (b - a) / count;
  let sum = f(a) + f(b);
  for (let i = 1; i < count; i += 1) sum += f(a + i * h) * (i % 2 === 0 ? 2 : 4);
  return (sum * h) / 3;
}
