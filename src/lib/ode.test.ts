import { describe, expect, it } from 'vitest';
import { rk4Step } from './ode';

describe('rk4Step', () => {
  it('integrates exponential decay accurately', () => {
    let state = [1];
    for (let i = 0; i < 1000; i += 1) state = rk4Step(state, 0.001, ([y = 0]) => [-y]);
    expect(Math.abs((state[0] ?? 0) - Math.exp(-1))).toBeLessThan(1e-14);
  });

  it('converges with fourth order', () => {
    const error = (steps: number) => {
      const dt = 1 / steps;
      let state = [1, 0];
      for (let i = 0; i < steps; i += 1) state = rk4Step(state, dt, ([y = 0, v = 0]) => [v, -y]);
      return Math.abs((state[0] ?? 0) - Math.cos(1));
    };
    const ratio = error(20) / error(40);
    expect(Math.abs(ratio - 16)).toBeLessThan(1);
  });

  it('leaves an equilibrium untouched', () => {
    expect(rk4Step([0, 0], 0.5, ([y = 0, v = 0]) => [v, -y])).toEqual([0, 0]);
  });
});
