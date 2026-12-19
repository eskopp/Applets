/**
 * Kardanisch aufgehängter Kreisel: Geometrie der Rahmen, Kardanwinkel, Gimbal Lock und die Bewegung der
 * Drehimpulsachse ohne und mit äußerem Drehmoment. Nichts in dieser Datei greift auf das DOM zu.
 *
 * Koordinaten: z zeigt nach oben, die Schwerkraft nach −z. Der Ständer (Basis) darf beliebig gedreht werden,
 * die Rahmen sind an ihm gelagert: Der äußere Rahmen dreht um die Ständerachse z_b um α, der innere Rahmen
 * um die dazu senkrechte Achse x_i um β, und der Rotor dreht um seine Figurenachse (senkrecht zu x_i).
 * Alle drei Achsen schneiden sich im Massenmittelpunkt.
 */

import { rk4Step } from '../../../lib/ode';

export type Vec3 = readonly [number, number, number];
export type Mat3 = readonly [Vec3, Vec3, Vec3];

export const GRAVITY = 9.81;

export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const length = (a: Vec3): number => Math.hypot(a[0], a[1], a[2]);
export const scale = (a: Vec3, factor: number): Vec3 => [
  a[0] * factor,
  a[1] * factor,
  a[2] * factor,
];
export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const normalize = (a: Vec3): Vec3 => scale(a, 1 / length(a));

export const rotationZ = (a: number): Mat3 => [
  [Math.cos(a), -Math.sin(a), 0],
  [Math.sin(a), Math.cos(a), 0],
  [0, 0, 1],
];
export const rotationX = (a: number): Mat3 => [
  [1, 0, 0],
  [0, Math.cos(a), -Math.sin(a)],
  [0, Math.sin(a), Math.cos(a)],
];
export const rotationY = (a: number): Mat3 => [
  [Math.cos(a), 0, Math.sin(a)],
  [0, 1, 0],
  [-Math.sin(a), 0, Math.cos(a)],
];

export const apply = (m: Mat3, v: Vec3): Vec3 => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];
export const transpose = (m: Mat3): Mat3 => [
  [m[0][0], m[1][0], m[2][0]],
  [m[0][1], m[1][1], m[2][1]],
  [m[0][2], m[1][2], m[2][2]],
];
export const multiply = (a: Mat3, b: Mat3): Mat3 => {
  const t = transpose(b);
  return [
    [dot(a[0], t[0]), dot(a[0], t[1]), dot(a[0], t[2])],
    [dot(a[1], t[0]), dot(a[1], t[1]), dot(a[1], t[2])],
    [dot(a[2], t[0]), dot(a[2], t[1]), dot(a[2], t[2])],
  ];
};

/** Orientierung des Ständers im Raum: erst um x neigen (pitch), dann um y rollen, dann um z drehen (yaw). Winkel in rad. */
export const baseMatrix = (yaw: number, pitch: number, roll: number): Mat3 =>
  multiply(rotationZ(yaw), multiply(rotationX(pitch), rotationY(roll)));

/** Richtung der Rotorachse im Ständersystem für die Kardanwinkel α (äußerer Rahmen) und β (innerer Rahmen). */
export const rotorAxisInBase = (alpha: number, beta: number): Vec3 => [
  -Math.sin(alpha) * Math.cos(beta),
  Math.cos(alpha) * Math.cos(beta),
  Math.sin(beta),
];

/** Achse des inneren Rahmens im Ständersystem (waagerecht, mit dem äußeren Rahmen gedreht). */
export const innerAxisInBase = (alpha: number): Vec3 => [Math.cos(alpha), Math.sin(alpha), 0];

export interface GimbalAngles {
  alpha: number;
  beta: number;
  /** sqrt(1 − s_z²) = cos β: Null bedeutet Gimbal Lock, die Rotorachse liegt auf der äußeren Rahmenachse. */
  margin: number;
}

/** Kardanwinkel, die nötig sind, damit die Rotorachse (im Ständersystem) die Richtung `axisInBase` hat. */
export function gimbalAngles(axisInBase: Vec3): GimbalAngles {
  const s = normalize(axisInBase);
  const beta = Math.asin(Math.max(-1, Math.min(1, s[2])));
  const margin = Math.hypot(s[0], s[1]);
  const alpha = margin < 1e-12 ? 0 : Math.atan2(-s[0], s[1]);
  return { alpha, beta, margin };
}

/** Der Ständer dreht sich im Raum, die Rotorachse bleibt fest: ihre Richtung im Ständersystem ist R_basisᵀ s. */
export const axisInBase = (base: Mat3, axisInSpace: Vec3): Vec3 =>
  apply(transpose(base), axisInSpace);

/**
 * Winkelgeschwindigkeit des äußeren Rahmens, die nötig ist, wenn der Ständer mit der Rate `baseRate` um die x-Achse
 * kippt: numerisch aus zwei dicht benachbarten Neigungen. Sie wächst bei Gimbal Lock über alle Grenzen.
 */
export function outerRateForPitch(
  axisInSpace: Vec3,
  yaw: number,
  pitch: number,
  roll: number,
  baseRate: number,
  h = 1e-5,
): number {
  const a1 = gimbalAngles(axisInBase(baseMatrix(yaw, pitch - h, roll), axisInSpace)).alpha;
  const a2 = gimbalAngles(axisInBase(baseMatrix(yaw, pitch + h, roll), axisInSpace)).alpha;
  let d = a2 - a1;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return (d / (2 * h)) * baseRate;
}

/** Zustand der Drehimpulsachse unter einem Drehmoment, das nur vom Zustand abhängt. */
export type Torque = (l: Vec3) => Vec3;

/** Ein Schritt für den Drehimpuls: dL/dt = M(L), Runge-Kutta vierter Ordnung. */
export function stepAngularMomentum(l: Vec3, torque: Torque, dt: number): Vec3 {
  const next = rk4Step(l, dt, (v) => torque([v[0] ?? 0, v[1] ?? 0, v[2] ?? 0]));
  return [next[0] ?? 0, next[1] ?? 0, next[2] ?? 0];
}

/** Konstantes äußeres Drehmoment, zum Beispiel von einer festen Kraft an einem Hebel, der mitgeführt wird. */
export const constantTorque =
  (m: Vec3): Torque =>
  () =>
    m;

/**
 * Drehmoment des Zusatzgewichts: Der Massenmittelpunkt liegt um d auf der Figurenachse vom Schnittpunkt der Achsen entfernt,
 * die Schwerkraft m g greift dort an. M = r × F mit r = d s und F = −m g e_z. Die Figurenachse ist s = L/|L|.
 */
export const heavyTorque =
  (mass: number, distance: number): Torque =>
  (l) => {
    const s = normalize(l);
    return cross(scale(s, distance), [0, 0, -mass * GRAVITY]);
  };

/** Präzessionsfrequenz des schweren Kreisels in der Näherung schneller Drehung: Ω = m g d / (I₃ ω₃). */
export const precessionRate = (mass: number, distance: number, spinMoment: number): number =>
  (mass * GRAVITY * distance) / spinMoment;

/** Trägheitsmoment einer Scheibe um die Figurenachse. */
export const discMoment = (mass: number, radius: number): number => 0.5 * mass * radius * radius;

export interface BearingForces {
  /** Gewichtskraft im Massenmittelpunkt und die Lagerkräfte an den beiden Achsenenden. */
  gravity: Vec3;
  bearingA: Vec3;
  bearingB: Vec3;
  force: Vec3;
  /** Drehmoment der drei Kräfte um den Massenmittelpunkt. */
  torque: Vec3;
}

/**
 * Idealer Versuch: Der Massenmittelpunkt liegt im Schnittpunkt der Achsen und ruht. Die Schwerkraft wird von den zwei Lagern am Rotor getragen,
 * die Achsenenden liegen bei ± halfLength · s. `imbalance` ist der Anteil der Last, den das Lager A mehr trägt (0 = gleich verteilt).
 * Die Lagerkräfte heben die Schwerkraft auf, die Hebelarme sind entgegengesetzt, das Drehmoment ist null, solange die Last gleich verteilt wird.
 */
export function idealForces(
  mass: number,
  axisInSpace: Vec3,
  halfLength: number,
  imbalance = 0,
): BearingForces {
  const weight = mass * GRAVITY;
  const a = scale([0, 0, 1], weight * (0.5 + imbalance));
  const b = scale([0, 0, 1], weight * (0.5 - imbalance));
  const gravity: Vec3 = [0, 0, -weight];
  const rA = scale(axisInSpace, halfLength);
  const rB = scale(axisInSpace, -halfLength);
  const torque = add(cross(rA, a), cross(rB, b));
  return { gravity, bearingA: a, bearingB: b, force: add(add(gravity, a), b), torque };
}

/** Der Drehimpuls im Raum: Betrag mal Richtung der Figurenachse (Näherung schneller Drehung). */
export const angularMomentum = (spinMoment: number, spin: number, axis: Vec3): Vec3 =>
  scale(axis, spinMoment * spin);

/** Winkel zwischen zwei Richtungen in rad. */
export const angleBetween = (a: Vec3, b: Vec3): number =>
  Math.acos(Math.max(-1, Math.min(1, dot(a, b) / (length(a) * length(b)))));
