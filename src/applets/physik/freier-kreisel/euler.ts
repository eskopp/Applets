/**
 * Drehmomentfreier starrer Körper: Eulersche Kreiselgleichungen im körperfesten Hauptachsensystem und
 * Orientierung als Quaternion. Nichts in dieser Datei greift auf das DOM zu.
 */

import { rk4Step } from '../../../lib/ode';

export interface Inertia {
  i1: number;
  i2: number;
  i3: number;
}

/** Winkelgeschwindigkeit im Körpersystem und Orientierung als Einheitsquaternion (w, x, y, z), Körper → Raum. */
export type State = readonly [number, number, number, number, number, number, number];

export function derivative(inertia: Inertia, state: State): number[] {
  const [w1, w2, w3, qw, qx, qy, qz] = state;
  const { i1, i2, i3 } = inertia;
  // Eulersche Gleichungen: I1 w1' = (I2 − I3) w2 w3 usw.
  const d1 = ((i2 - i3) * w2 * w3) / i1;
  const d2 = ((i3 - i1) * w3 * w1) / i2;
  const d3 = ((i1 - i2) * w1 * w2) / i3;
  // q' = 1/2 q ⊗ (0, ω) für die Winkelgeschwindigkeit im Körpersystem.
  const dqw = 0.5 * (-qx * w1 - qy * w2 - qz * w3);
  const dqx = 0.5 * (qw * w1 + qy * w3 - qz * w2);
  const dqy = 0.5 * (qw * w2 + qz * w1 - qx * w3);
  const dqz = 0.5 * (qw * w3 + qx * w2 - qy * w1);
  return [d1, d2, d3, dqw, dqx, dqy, dqz];
}

export function step(inertia: Inertia, state: State, dt: number): State {
  const next = rk4Step(state, dt, (s) => derivative(inertia, s as unknown as State));
  const norm = Math.hypot(next[3]!, next[4]!, next[5]!, next[6]!);
  return [
    next[0]!,
    next[1]!,
    next[2]!,
    next[3]! / norm,
    next[4]! / norm,
    next[5]! / norm,
    next[6]! / norm,
  ];
}

export const rotationalEnergy = ({ i1, i2, i3 }: Inertia, [w1, w2, w3]: State): number =>
  0.5 * (i1 * w1 * w1 + i2 * w2 * w2 + i3 * w3 * w3);

/** Drehimpuls im Körpersystem, L = I ω. */
export const angularMomentumBody = (
  { i1, i2, i3 }: Inertia,
  [w1, w2, w3]: State,
): [number, number, number] => [i1 * w1, i2 * w2, i3 * w3];

export const angularMomentumMagnitude = (inertia: Inertia, state: State): number =>
  Math.hypot(...angularMomentumBody(inertia, state));

/** Drehmatrix Körper → Raum aus dem Quaternion (Zeilen). */
export function rotationMatrix([, , , w, x, y, z]: State): number[][] {
  return [
    [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
    [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
    [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
  ];
}

/** Drehimpuls im Raumsystem: muss konstant bleiben. */
export function angularMomentumSpace(inertia: Inertia, state: State): [number, number, number] {
  const r = rotationMatrix(state);
  const [l1, l2, l3] = angularMomentumBody(inertia, state);
  return [
    r[0]![0]! * l1 + r[0]![1]! * l2 + r[0]![2]! * l3,
    r[1]![0]! * l1 + r[1]![1]! * l2 + r[1]![2]! * l3,
    r[2]![0]! * l1 + r[2]![1]! * l2 + r[2]![2]! * l3,
  ];
}

/** Trägheitsmomente eines homogenen Quaders mit Kantenlängen a, b, c (Masse m) um die drei Achsen durch den Schwerpunkt. */
export function cuboidInertia(mass: number, a: number, b: number, c: number): Inertia {
  return {
    i1: (mass * (b * b + c * c)) / 12,
    i2: (mass * (a * a + c * c)) / 12,
    i3: (mass * (a * a + b * b)) / 12,
  };
}

/** Achse mit der mittleren Hauptträgheit (labil): Index 0, 1 oder 2. */
export function intermediateAxis({ i1, i2, i3 }: Inertia): number {
  const sorted = [i1, i2, i3]
    .map((value, index) => ({ value, index }))
    .sort((p, q) => p.value - q.value);
  return sorted[1]!.index;
}

/** Wachstumsrate einer kleinen Störung bei Drehung um die mittlere Achse: λ = ω sqrt((I2 − I1)(I3 − I2)/(I1 I3)), I1 < I2 < I3. */
export function instabilityRate({ i1, i2, i3 }: Inertia, omega: number): number {
  const [a, b, c] = [i1, i2, i3].sort((p, q) => p - q) as [number, number, number];
  return omega * Math.sqrt(((b - a) * (c - b)) / (a * c));
}

/** Kleine Schwingungsfrequenz der Störung bei Drehung um die kleinste oder größte Achse: Ω = ω sqrt((I_b − I_a)(I_b − I_c)/(I_a I_c)). */
export function stableFrequency(inertia: Inertia, axis: 0 | 2, omega: number): number {
  const [a, b, c] = [inertia.i1, inertia.i2, inertia.i3] as const;
  const [main, other1, other2] = axis === 0 ? [a, b, c] : [c, a, b];
  return omega * Math.sqrt(((main - other1) * (main - other2)) / (other1 * other2));
}

/** Symmetrischer Kreisel (I1 = I2): Präzessionsfrequenz im Körpersystem Ω = (I3 − I1)/I1 · ω3. */
export const symmetricPrecession = (i1: number, i3: number, omega3: number): number =>
  ((i3 - i1) / i1) * omega3;
