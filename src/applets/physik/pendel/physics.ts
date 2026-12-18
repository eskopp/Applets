/**
 * Mathematical pendulum: a point mass m on a massless rod of length L in a constant gravitational
 * field g, moving in one plane, with a damping torque proportional to the angular velocity:
 *
 *   theta'' + gamma * theta' + (g / L) * sin(theta) = 0
 *
 * theta is measured from the downward vertical in radians. Nothing in this file touches the DOM.
 */

export interface PendulumParams {
  /** Rod length in m. */
  length: number;
  /** Gravitational acceleration in m/s². */
  gravity: number;
  /** Damping coefficient gamma in 1/s, zero means no damping. */
  damping: number;
  /** Mass in kg. It scales the energies and has no influence on the motion. */
  mass: number;
}

export interface PendulumState {
  /** Angle in rad. */
  theta: number;
  /** Angular velocity in rad/s. */
  omega: number;
}

export interface Energies {
  kinetic: number;
  potential: number;
  total: number;
}

export const DEFAULT_PARAMS: PendulumParams = { length: 1, gravity: 9.81, damping: 0, mass: 1 };

/** Natural angular frequency omega0 = sqrt(g / L) of the small-angle motion in rad/s. */
export function naturalFrequency(params: PendulumParams): number {
  return Math.sqrt(params.gravity / params.length);
}

/** Period 2 pi sqrt(L / g) of the small-angle approximation in s. */
export function smallAnglePeriod(params: PendulumParams): number {
  return (2 * Math.PI) / naturalFrequency(params);
}

/**
 * Angular acceleration. With `linear` set, sin(theta) is replaced by theta, which is the
 * small-angle approximation.
 */
export function angularAcceleration(
  theta: number,
  omega: number,
  params: PendulumParams,
  linear = false,
): number {
  const restoring = (params.gravity / params.length) * (linear ? theta : Math.sin(theta));
  return -restoring - params.damping * omega;
}

/** One step of the classical fourth-order Runge-Kutta method with step size `dt` in s. */
export function rk4Step(
  state: PendulumState,
  params: PendulumParams,
  dt: number,
  linear = false,
): PendulumState {
  const { theta, omega } = state;
  const a1 = angularAcceleration(theta, omega, params, linear);
  const k1 = { theta: omega, omega: a1 };

  const theta2 = theta + 0.5 * dt * k1.theta;
  const omega2 = omega + 0.5 * dt * k1.omega;
  const k2 = { theta: omega2, omega: angularAcceleration(theta2, omega2, params, linear) };

  const theta3 = theta + 0.5 * dt * k2.theta;
  const omega3 = omega + 0.5 * dt * k2.omega;
  const k3 = { theta: omega3, omega: angularAcceleration(theta3, omega3, params, linear) };

  const theta4 = theta + dt * k3.theta;
  const omega4 = omega + dt * k3.omega;
  const k4 = { theta: omega4, omega: angularAcceleration(theta4, omega4, params, linear) };

  return {
    theta: theta + (dt / 6) * (k1.theta + 2 * k2.theta + 2 * k3.theta + k4.theta),
    omega: omega + (dt / 6) * (k1.omega + 2 * k2.omega + 2 * k3.omega + k4.omega),
  };
}

/**
 * Kinetic energy m L² omega² / 2 and potential energy m g L (1 - cos theta) of the full
 * (nonlinear) pendulum in J. The potential energy is zero at the lowest point.
 */
export function energies(state: PendulumState, params: PendulumParams): Energies {
  const kinetic = 0.5 * params.mass * params.length ** 2 * state.omega ** 2;
  const potential = params.mass * params.gravity * params.length * (1 - Math.cos(state.theta));
  return { kinetic, potential, total: kinetic + potential };
}

/**
 * Complete elliptic integral of the first kind K(k) for the modulus k in [0, 1), computed with the
 * arithmetic-geometric mean. K(0) = pi / 2, and K grows without bound for k -> 1.
 */
export function completeEllipticK(k: number): number {
  if (k < 0 || k > 1) throw new RangeError('The modulus k must lie in [0, 1]');
  if (k === 1) return Infinity;
  let a = 1;
  let b = Math.sqrt(1 - k * k);
  while (Math.abs(a - b) > 1e-15 * a) {
    [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
  }
  return Math.PI / (2 * a);
}

/**
 * Exact period of the undamped pendulum released at rest from `theta0` (rad, |theta0| < pi) in s:
 * T = 4 sqrt(L / g) K(sin(theta0 / 2)).
 */
export function exactPeriod(theta0: number, params: PendulumParams): number {
  const modulus = Math.sin(Math.abs(theta0) / 2);
  return 4 * Math.sqrt(params.length / params.gravity) * completeEllipticK(modulus);
}

/** Ratio T / T0 of the exact period to the small-angle period, which depends on theta0 alone. */
export function periodRatio(theta0: number): number {
  return (2 / Math.PI) * completeEllipticK(Math.sin(Math.abs(theta0) / 2));
}

/** Series 1 + theta0² / 16 + 11 theta0⁴ / 3072 for T / T0, valid for small amplitudes. */
export function periodRatioSeries(theta0: number): number {
  return 1 + theta0 ** 2 / 16 + (11 * theta0 ** 4) / 3072;
}

/**
 * Analytic solution of the linear damped oscillator theta'' + gamma theta' + omega0² theta = 0
 * with theta(0) = theta0 and theta'(0) = 0. Covers weak damping (oscillation), the aperiodic
 * limit and strong damping (creeping).
 */
export function linearSolution(t: number, theta0: number, params: PendulumParams): PendulumState {
  const omega0 = naturalFrequency(params);
  const half = params.damping / 2;
  const discriminant = omega0 * omega0 - half * half;
  const tolerance = 1e-9 * omega0 * omega0;

  if (discriminant > tolerance) {
    const omegaD = Math.sqrt(discriminant);
    const decay = Math.exp(-half * t);
    return {
      theta: theta0 * decay * (Math.cos(omegaD * t) + (half / omegaD) * Math.sin(omegaD * t)),
      omega: -theta0 * decay * ((omega0 * omega0) / omegaD) * Math.sin(omegaD * t),
    };
  }
  if (discriminant >= -tolerance) {
    const decay = Math.exp(-half * t);
    return {
      theta: theta0 * decay * (1 + half * t),
      omega: -theta0 * half * half * t * decay,
    };
  }
  const root = Math.sqrt(-discriminant);
  const r1 = -half + root;
  const r2 = -half - root;
  const e1 = Math.exp(r1 * t);
  const e2 = Math.exp(r2 * t);
  return {
    theta: (theta0 * (r1 * e2 - r2 * e1)) / (r1 - r2),
    omega: (theta0 * r1 * r2 * (e2 - e1)) / (r1 - r2),
  };
}

/** Period 2 pi / omega_d of the weakly damped linear oscillator in s, or null if it does not oscillate. */
export function dampedPeriod(params: PendulumParams): number | null {
  const omega0 = naturalFrequency(params);
  const discriminant = omega0 * omega0 - (params.damping / 2) ** 2;
  return discriminant > 0 ? (2 * Math.PI) / Math.sqrt(discriminant) : null;
}

/** Damping coefficient at which the linear pendulum stops oscillating, 2 omega0 in 1/s. */
export function criticalDamping(params: PendulumParams): number {
  return 2 * naturalFrequency(params);
}

/** Converts degrees to radians. */
export const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

/** Converts radians to degrees. */
export const toDegrees = (radians: number): number => (radians * 180) / Math.PI;
