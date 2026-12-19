/**
 * Brusselator (Prigogine und Lefever, 1968), ein theoretisches Modell chemischer Oszillationen.
 * Reaktionsschema mit konstant gehaltenen Konzentrationen A und B:
 *   A -> X,  B + X -> Y + D,  2 X + Y -> 3 X,  X -> E.
 * In dimensionslosen Einheiten gilt dx/dt = A + x² y - (B + 1) x und dy/dt = B x - x² y.
 * Nichts in dieser Datei greift auf das DOM zu.
 */

import { rk4Step } from '../../../lib/ode';

export interface Params {
  a: number;
  b: number;
}

export type State = readonly [number, number];

export function derivative({ a, b }: Params, [x, y]: State): [number, number] {
  return [a + x * x * y - (b + 1) * x, b * x - x * x * y];
}

/** Der einzige stationäre Zustand: x = A, y = B / A. */
export const steadyState = ({ a, b }: Params): [number, number] => [a, b / a];

/** Hopf-Schwelle: Oberhalb von B = 1 + A² wird der stationäre Zustand instabil. */
export const hopfThreshold = (a: number): number => 1 + a * a;

export interface Stability {
  trace: number;
  determinant: number;
  /** Real- und Imaginärteil des einen Eigenwerts mit positivem Imaginärteil (oder beider reeller). */
  eigenvalues: [number, number][];
  stable: boolean;
  kind: 'stabiler Knoten' | 'stabiler Strudel' | 'instabiler Strudel' | 'instabiler Knoten';
}

/** Linearisierung im stationären Zustand: Jacobi-Matrix [[B-1, A²], [-B, -A²]]. */
export function stability({ a, b }: Params): Stability {
  const trace = b - 1 - a * a;
  const determinant = a * a;
  const discriminant = trace * trace - 4 * determinant;
  const eigenvalues: [number, number][] =
    discriminant < 0
      ? [
          [trace / 2, Math.sqrt(-discriminant) / 2],
          [trace / 2, -Math.sqrt(-discriminant) / 2],
        ]
      : [
          [(trace + Math.sqrt(discriminant)) / 2, 0],
          [(trace - Math.sqrt(discriminant)) / 2, 0],
        ];
  const spiral = discriminant < 0;
  const stable = trace < 0;
  return {
    trace,
    determinant,
    eigenvalues,
    stable,
    kind: spiral
      ? stable
        ? 'stabiler Strudel'
        : 'instabiler Strudel'
      : stable
        ? 'stabiler Knoten'
        : 'instabiler Knoten',
  };
}

/** Ein Schritt des Runge-Kutta-Verfahrens vierter Ordnung. */
export function step(params: Params, state: State, dt: number): [number, number] {
  const next = rk4Step(state, dt, (s) => derivative(params, [s[0] ?? 0, s[1] ?? 0]));
  return [next[0] ?? 0, next[1] ?? 0];
}

export interface Trajectory {
  time: number[];
  x: number[];
  y: number[];
}

export function simulate(params: Params, start: State, duration: number, dt = 0.01): Trajectory {
  const steps = Math.round(duration / dt);
  const result: Trajectory = { time: [0], x: [start[0]], y: [start[1]] };
  let state: State = start;
  for (let i = 1; i <= steps; i += 1) {
    state = step(params, state, dt);
    result.time.push(i * dt);
    result.x.push(state[0]);
    result.y.push(state[1]);
  }
  return result;
}

/** Mittlere Periode aus den Aufwärts-Durchgängen von x durch den stationären Wert, null bei weniger als zwei. */
export function measurePeriod(params: Params, trajectory: Trajectory, skip = 0): number | null {
  const level = steadyState(params)[0];
  const crossings: number[] = [];
  for (let i = 1; i < trajectory.x.length; i += 1) {
    const before = (trajectory.x[i - 1] ?? 0) - level;
    const after = (trajectory.x[i] ?? 0) - level;
    const t0 = trajectory.time[i - 1] ?? 0;
    const t1 = trajectory.time[i] ?? 0;
    if (t0 >= skip && before < 0 && after >= 0) {
      crossings.push(t0 + (t1 - t0) * (-before / (after - before)));
    }
  }
  if (crossings.length < 2) return null;
  return ((crossings.at(-1) ?? 0) - (crossings[0] ?? 0)) / (crossings.length - 1);
}

/** Kleinster und größter Wert von x nach der Einschwingzeit, ein Maß für die Amplitude. */
export function amplitudeRange(trajectory: Trajectory, skip: number): [number, number] {
  let low = Infinity;
  let high = -Infinity;
  trajectory.time.forEach((time, index) => {
    if (time < skip) return;
    const x = trajectory.x[index] ?? 0;
    low = Math.min(low, x);
    high = Math.max(high, x);
  });
  return [low, high];
}

/** Gitter für ein Bifurkationsdiagramm: für jedes B der kleinste und größte Wert von x nach dem Einschwingen. */
export function bifurcation(
  a: number,
  bMin: number,
  bMax: number,
  count: number,
): { b: number; low: number; high: number }[] {
  const result: { b: number; low: number; high: number }[] = [];
  for (let i = 0; i < count; i += 1) {
    const b = bMin + ((bMax - bMin) * i) / (count - 1);
    const params = { a, b };
    const [x0, y0] = steadyState(params);
    const trajectory = simulate(params, [x0 + 0.1, y0], 220, 0.02);
    const [low, high] = amplitudeRange(trajectory, 160);
    result.push({ b, low, high });
  }
  return result;
}
