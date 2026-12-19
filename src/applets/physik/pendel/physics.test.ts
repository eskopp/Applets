import { describe, expect, it } from 'vitest';
import {
  completeEllipticK,
  criticalDamping,
  dampedPeriod,
  energies,
  exactPeriod,
  linearSolution,
  naturalFrequency,
  periodDeviationPercent,
  periodRatio,
  periodRatioSeries,
  rk4Step,
  sineErrorPercent,
  smallAnglePeriod,
  toRadians,
  type PendulumParams,
  type PendulumState,
} from './physics';

const earth: PendulumParams = { length: 1, gravity: 9.81, damping: 0, mass: 1 };

function integrate(
  start: PendulumState,
  params: PendulumParams,
  duration: number,
  dt: number,
  linear = false,
): PendulumState {
  let state = start;
  const steps = Math.round(duration / dt);
  for (let i = 0; i < steps; i += 1) state = rk4Step(state, params, dt, linear);
  return state;
}

describe('complete elliptic integral K', () => {
  it('equals pi / 2 for k = 0', () => {
    expect(completeEllipticK(0)).toBeCloseTo(Math.PI / 2, 14);
  });

  it('matches tabulated values', () => {
    // Abramowitz and Stegun, table 17.1: K(m = 0.5) = 1.8540746773013719
    expect(completeEllipticK(Math.sqrt(0.5))).toBeCloseTo(1.8540746773013719, 12);
    // K(m = 0.9) = 2.5780921133481733
    expect(completeEllipticK(Math.sqrt(0.9))).toBeCloseTo(2.5780921133481733, 12);
  });

  it('diverges at k = 1 and rejects values outside [0, 1]', () => {
    expect(completeEllipticK(1)).toBe(Infinity);
    expect(() => completeEllipticK(1.1)).toThrow(RangeError);
    expect(() => completeEllipticK(-0.1)).toThrow(RangeError);
  });
});

describe('period of the undamped pendulum', () => {
  it('reduces to 2 pi sqrt(L / g) for small amplitudes', () => {
    const t0 = 2 * Math.PI * Math.sqrt(1 / 9.81);
    expect(smallAnglePeriod(earth)).toBeCloseTo(t0, 12);
    expect(exactPeriod(toRadians(0.01), earth) / t0).toBeCloseTo(1, 7);
  });

  it('gives the known ratio 1.18034 at 90 degrees', () => {
    expect(periodRatio(Math.PI / 2)).toBeCloseTo(1.1803405990161, 10);
  });

  it('agrees with the series 1 + theta0² / 16 + 11 theta0⁴ / 3072 for small angles', () => {
    for (const degrees of [5, 10, 20]) {
      const angle = toRadians(degrees);
      expect(Math.abs(periodRatio(angle) - periodRatioSeries(angle))).toBeLessThan(
        angle ** 6 / 100,
      );
    }
  });

  it('grows without bound towards the inverted position', () => {
    expect(periodRatio(toRadians(179.9))).toBeGreaterThan(5);
  });

  it('is reproduced by the numerical integration at 90 degrees', () => {
    const expected = exactPeriod(Math.PI / 2, earth);
    const steps = 2000;
    let state: PendulumState = { theta: Math.PI / 2, omega: 0 };
    for (let i = 0; i < steps; i += 1) state = rk4Step(state, earth, expected / steps);
    // After exactly one exact period the pendulum is back at its start.
    expect(state.theta).toBeCloseTo(Math.PI / 2, 8);
    expect(Math.abs(state.omega)).toBeLessThan(1e-7);
  });
});

describe('numerical integration, undamped', () => {
  it('follows the analytic small-angle solution theta0 cos(omega0 t)', () => {
    const theta0 = 0.001;
    const omega0 = naturalFrequency(earth);
    let state: PendulumState = { theta: theta0, omega: 0 };
    let worst = 0;
    for (let step = 1; step <= 20000; step += 1) {
      state = rk4Step(state, earth, 1 / 1000);
      const t = step / 1000;
      worst = Math.max(worst, Math.abs(state.theta - theta0 * Math.cos(omega0 * t)));
    }
    expect(worst / theta0).toBeLessThan(1e-5);
  });

  it('conserves the total energy over many periods at a large amplitude', () => {
    const params = { ...earth, length: 2.5, mass: 3 };
    const start: PendulumState = { theta: toRadians(150), omega: 0 };
    const reference = energies(start, params).total;
    let state = start;
    let worst = 0;
    for (let step = 0; step < 600000; step += 1) {
      state = rk4Step(state, params, 1 / 1000);
      if (step % 1000 === 0) {
        worst = Math.max(worst, Math.abs(energies(state, params).total - reference) / reference);
      }
    }
    expect(worst).toBeLessThan(1e-9);
  });

  it('stays at rest at the stable equilibrium', () => {
    const end = integrate({ theta: 0, omega: 0 }, earth, 50, 1 / 100);
    expect(end.theta).toBe(0);
    expect(end.omega).toBe(0);
  });

  it('turns back at the release angle with zero velocity (amplitude symmetry)', () => {
    const theta0 = toRadians(120);
    const half = exactPeriod(theta0, earth) / 2;
    const end = integrate({ theta: theta0, omega: 0 }, earth, half, 1 / 2000);
    expect(end.theta).toBeCloseTo(-theta0, 6);
  });

  it('is independent of the mass', () => {
    const light = integrate({ theta: 1, omega: 0 }, { ...earth, mass: 0.1 }, 5, 1 / 500);
    const heavy = integrate({ theta: 1, omega: 0 }, { ...earth, mass: 9 }, 5, 1 / 500);
    expect(light).toEqual(heavy);
  });

  it('is time reversible: reversing the velocity retraces the path', () => {
    const forward = integrate({ theta: 2, omega: 0.5 }, earth, 3, 1 / 2000);
    const back = integrate({ theta: forward.theta, omega: -forward.omega }, earth, 3, 1 / 2000);
    expect(back.theta).toBeCloseTo(2, 8);
    expect(back.omega).toBeCloseTo(-0.5, 8);
  });
});

describe('damped motion', () => {
  const cases: [string, number][] = [
    ['weak damping (oscillation)', 0.8],
    ['almost aperiodic', 6.2],
    ['critical damping', 2 * Math.sqrt(9.81)],
    ['strong damping (creeping)', 14],
  ];

  for (const [name, damping] of cases) {
    it(`matches the analytic linear solution for ${name}`, () => {
      const params = { ...earth, damping };
      const theta0 = 0.001;
      let state: PendulumState = { theta: theta0, omega: 0 };
      let worst = 0;
      for (let step = 1; step <= 6000; step += 1) {
        state = rk4Step(state, params, 1 / 1000, true);
        const exact = linearSolution(step / 1000, theta0, params);
        worst = Math.max(
          worst,
          Math.abs(state.theta - exact.theta),
          Math.abs(state.omega - exact.omega) / 3,
        );
      }
      expect(worst / theta0).toBeLessThan(1e-6);
    });
  }

  it('starts with the given initial conditions in every regime', () => {
    for (const damping of [0, 1, criticalDamping(earth), 20]) {
      const start = linearSolution(0, 0.3, { ...earth, damping });
      expect(start.theta).toBeCloseTo(0.3, 12);
      expect(start.omega).toBeCloseTo(0, 12);
    }
  });

  it('never gains energy and never creeps through zero when strongly damped', () => {
    const params = { ...earth, damping: 1.5 };
    let state: PendulumState = { theta: toRadians(120), omega: 0 };
    let previous = energies(state, params).total;
    for (let step = 0; step < 20000; step += 1) {
      state = rk4Step(state, params, 1 / 1000);
      const total = energies(state, params).total;
      expect(total).toBeLessThanOrEqual(previous + 1e-12);
      previous = total;
    }
    const strong = { ...earth, damping: 25 };
    let creeping: PendulumState = { theta: 0.5, omega: 0 };
    for (let step = 0; step < 20000; step += 1) {
      creeping = rk4Step(creeping, strong, 1 / 1000);
      expect(creeping.theta).toBeGreaterThan(-1e-9);
    }
  });

  it('shows the damped period 2 pi / omega_d only below critical damping', () => {
    expect(dampedPeriod({ ...earth, damping: 0 })).toBeCloseTo(smallAnglePeriod(earth), 12);
    expect(dampedPeriod({ ...earth, damping: criticalDamping(earth) })).toBeNull();
    expect(dampedPeriod({ ...earth, damping: 30 })).toBeNull();
  });

  it('decays the amplitude with exp(-gamma t / 2)', () => {
    const params = { ...earth, damping: 0.5 };
    const period = smallAnglePeriod(params);
    const first = linearSolution(period / 4, 0.01, params);
    const second = linearSolution(period / 4 + 4 * period, 0.01, params);
    const ratio = Math.abs(second.omega) / Math.abs(first.omega);
    expect(ratio).toBeCloseTo(Math.exp(-(params.damping / 2) * 4 * period), 2);
  });
});

describe('energies', () => {
  it('are zero at rest at the bottom and m g L (1 - cos) at rest at an angle', () => {
    expect(energies({ theta: 0, omega: 0 }, earth).total).toBe(0);
    const raised = energies({ theta: Math.PI / 2, omega: 0 }, { ...earth, mass: 2, length: 3 });
    expect(raised.kinetic).toBe(0);
    expect(raised.potential).toBeCloseTo(2 * 9.81 * 3, 12);
  });

  it('are purely kinetic at the bottom with m L² omega² / 2', () => {
    const state = { theta: 0, omega: 2 };
    expect(energies(state, { ...earth, mass: 2, length: 3 }).kinetic).toBeCloseTo(
      0.5 * 2 * 9 * 4,
      12,
    );
  });
});

describe('table helpers', () => {
  it('match known values for the period table', () => {
    expect(Math.abs(periodRatio(toRadians(90)) - 1.1803406)).toBeLessThan(1e-6);
    expect(Math.abs(periodDeviationPercent(toRadians(90)) - 18.034)).toBeLessThan(1e-3);
  });

  it('give the expected size of the sine error', () => {
    expect(Math.abs(sineErrorPercent(toRadians(10)) - 0.51)).toBeLessThan(0.01);
    expect(Math.abs(sineErrorPercent(toRadians(30)) - 4.72)).toBeLessThan(0.01);
  });
});
