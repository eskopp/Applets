/** Doppelpendel aus zwei Punktmassen an starren, masselosen Stangen. Winkel von der Senkrechten nach unten. */

import { rk4Step } from '../../../lib/ode';

export interface Params {
  m1: number;
  m2: number;
  l1: number;
  l2: number;
  g: number;
}

/** Zustand (θ1, ω1, θ2, ω2). */
export type State = readonly [number, number, number, number];

export const DEFAULT_PARAMS: Params = { m1: 1, m2: 1, l1: 1, l2: 1, g: 9.81 };

/** Bewegungsgleichungen aus der Lagrange-Funktion, nach den Winkelbeschleunigungen aufgelöst. */
export function derivative(p: Params, [t1, w1, t2, w2]: State): [number, number, number, number] {
  const delta = t1 - t2;
  const denominator = 2 * p.m1 + p.m2 - p.m2 * Math.cos(2 * delta);
  const a1 =
    (-p.g * (2 * p.m1 + p.m2) * Math.sin(t1) -
      p.m2 * p.g * Math.sin(t1 - 2 * t2) -
      2 * Math.sin(delta) * p.m2 * (w2 * w2 * p.l2 + w1 * w1 * p.l1 * Math.cos(delta))) /
    (p.l1 * denominator);
  const a2 =
    (2 *
      Math.sin(delta) *
      (w1 * w1 * p.l1 * (p.m1 + p.m2) +
        p.g * (p.m1 + p.m2) * Math.cos(t1) +
        w2 * w2 * p.l2 * p.m2 * Math.cos(delta))) /
    (p.l2 * denominator);
  return [w1, a1, w2, a2];
}

export function step(p: Params, state: State, dt: number): State {
  const next = rk4Step(state, dt, (s) =>
    derivative(p, [s[0] ?? 0, s[1] ?? 0, s[2] ?? 0, s[3] ?? 0]),
  );
  return [next[0] ?? 0, next[1] ?? 0, next[2] ?? 0, next[3] ?? 0];
}

export function energy(
  p: Params,
  [t1, w1, t2, w2]: State,
): { kinetic: number; potential: number; total: number } {
  const kinetic =
    0.5 * (p.m1 + p.m2) * p.l1 * p.l1 * w1 * w1 +
    0.5 * p.m2 * p.l2 * p.l2 * w2 * w2 +
    p.m2 * p.l1 * p.l2 * w1 * w2 * Math.cos(t1 - t2);
  const potential = -(p.m1 + p.m2) * p.g * p.l1 * Math.cos(t1) - p.m2 * p.g * p.l2 * Math.cos(t2);
  return { kinetic, potential, total: kinetic + potential };
}

/** Kartesische Positionen der beiden Massen, y nach oben, Aufhängepunkt im Ursprung. */
export function positions(
  p: Params,
  [t1, , t2]: State,
): { x1: number; y1: number; x2: number; y2: number } {
  const x1 = p.l1 * Math.sin(t1);
  const y1 = -p.l1 * Math.cos(t1);
  return { x1, y1, x2: x1 + p.l2 * Math.sin(t2), y2: y1 - p.l2 * Math.cos(t2) };
}

/** Eigenfrequenzen der kleinen Schwingungen (Normalmoden) für gleiche Massen und Längen: ω² = (g/l)(2 ∓ √2). */
export function normalModes(g: number, l: number): [number, number] {
  return [Math.sqrt((g / l) * (2 - Math.SQRT2)), Math.sqrt((g / l) * (2 + Math.SQRT2))];
}

/** Abstand zweier Zustände im Phasenraum, die Winkel auf [-π, π] zurückgeführt. */
export function separation(a: State, b: State): number {
  const wrap = (x: number) =>
    ((((x + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
  return Math.hypot(wrap(a[0] - b[0]), a[1] - b[1], wrap(a[2] - b[2]), a[3] - b[3]);
}

/** Läuft beide Zustände `duration` weiter und liefert Abstand über der Zeit, zur Abschätzung des Lyapunov-Exponenten. */
export function divergence(
  p: Params,
  a: State,
  b: State,
  duration: number,
  dt = 0.002,
): { time: number; distance: number }[] {
  const result = [{ time: 0, distance: separation(a, b) }];
  let x = a;
  let y = b;
  const steps = Math.round(duration / dt);
  for (let i = 1; i <= steps; i += 1) {
    x = step(p, x, dt);
    y = step(p, y, dt);
    if (i % 25 === 0) result.push({ time: i * dt, distance: separation(x, y) });
  }
  return result;
}

/** Steigung der Anpassung von ln(Abstand) über der Zeit, ein Schätzwert des größten Lyapunov-Exponenten. */
export function lyapunovFit(
  samples: readonly { time: number; distance: number }[],
  from: number,
  to: number,
): number | null {
  const points = samples.filter((s) => s.time >= from && s.time <= to && s.distance > 0);
  if (points.length < 3) return null;
  const n = points.length;
  const meanT = points.reduce((s, p) => s + p.time, 0) / n;
  const logs = points.map((p) => Math.log(p.distance));
  const meanL = logs.reduce((s, v) => s + v, 0) / n;
  let numerator = 0;
  let denominator = 0;
  points.forEach((point, i) => {
    numerator += (point.time - meanT) * (logs[i]! - meanL);
    denominator += (point.time - meanT) ** 2;
  });
  return numerator / denominator;
}
