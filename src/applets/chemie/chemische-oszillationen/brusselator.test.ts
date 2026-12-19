import { describe, expect, it } from 'vitest';
import {
  amplitudeRange,
  bifurcation,
  derivative,
  hopfThreshold,
  measurePeriod,
  simulate,
  stability,
  steadyState,
} from './brusselator';

describe('stationärer Zustand und Stabilität', () => {
  it('ist ein Fixpunkt der Gleichungen', () => {
    for (const [a, b] of [
      [1, 1.5],
      [0.7, 3],
      [2, 4],
    ] as const) {
      const [dx, dy] = derivative({ a, b }, steadyState({ a, b }));
      expect(dx).toBeCloseTo(0, 12);
      expect(dy).toBeCloseTo(0, 12);
    }
  });

  it('Hopf-Schwelle B = 1 + A²: die Spur der Jacobi-Matrix wechselt das Vorzeichen', () => {
    const a = 1.3;
    expect(stability({ a, b: hopfThreshold(a) - 0.01 }).stable).toBe(true);
    expect(stability({ a, b: hopfThreshold(a) + 0.01 }).stable).toBe(false);
    expect(stability({ a, b: hopfThreshold(a) }).trace).toBeCloseTo(0, 12);
  });

  it('Eigenwerte stimmen mit der numerischen Jacobi-Matrix überein', () => {
    const params = { a: 1, b: 3 };
    const [x, y] = steadyState(params);
    const h = 1e-6;
    const d = (i: 0 | 1, j: 0 | 1) => {
      const plus: [number, number] = [x + (j === 0 ? h : 0), y + (j === 1 ? h : 0)];
      const minus: [number, number] = [x - (j === 0 ? h : 0), y - (j === 1 ? h : 0)];
      return (derivative(params, plus)[i] - derivative(params, minus)[i]) / (2 * h);
    };
    const trace = d(0, 0) + d(1, 1);
    const determinant = d(0, 0) * d(1, 1) - d(0, 1) * d(1, 0);
    const result = stability(params);
    expect(trace).toBeCloseTo(result.trace, 6);
    expect(determinant).toBeCloseTo(result.determinant, 6);
    expect(result.kind).toBe('instabiler Strudel');
  });

  it('Eigenfrequenz an der Schwelle ist A', () => {
    const a = 1.4;
    const eigen = stability({ a, b: hopfThreshold(a) }).eigenvalues[0]!;
    expect(Math.abs(eigen[1])).toBeCloseTo(a, 10);
    expect(eigen[0]).toBeCloseTo(0, 10);
  });
});

describe('Simulation', () => {
  it('unterhalb der Schwelle kehrt die Lösung zum stationären Zustand zurück', () => {
    const params = { a: 1, b: 1.5 };
    const trajectory = simulate(params, [1.8, 1], 120, 0.01);
    expect(trajectory.x.at(-1)).toBeCloseTo(1, 4);
    expect(trajectory.y.at(-1)).toBeCloseTo(1.5, 4);
  });

  it('oberhalb der Schwelle schwingt die Lösung dauerhaft, die Periode liegt nahe 2π/A', () => {
    const params = { a: 1, b: 2.2 };
    const trajectory = simulate(params, [1.05, 2.2], 600, 0.01);
    const period = measurePeriod(params, trajectory, 300)!;
    expect(Math.abs(period / (2 * Math.PI) - 1)).toBeLessThan(0.05);
    const [low, high] = amplitudeRange(trajectory, 400);
    expect(high - low).toBeGreaterThan(0.5);
  });

  it('der Grenzzyklus hängt nicht vom Startpunkt ab', () => {
    const params = { a: 1, b: 3 };
    const first = amplitudeRange(simulate(params, [0.5, 0.5], 500, 0.01), 400);
    const second = amplitudeRange(simulate(params, [3, 2], 500, 0.01), 400);
    expect(first[0]).toBeCloseTo(second[0], 2);
    expect(first[1]).toBeCloseTo(second[1], 2);
  });

  it('verdoppeln der Schrittzahl ändert das Ergebnis nur minimal (Konvergenz)', () => {
    const params = { a: 1, b: 3 };
    const coarse = simulate(params, [1, 1], 20, 0.02);
    const fine = simulate(params, [1, 1], 20, 0.01);
    expect(coarse.x.at(-1)).toBeCloseTo(fine.x.at(-1) ?? 0, 4);
  });

  it('Bifurkationsdiagramm: Amplitude null unterhalb, positiv oberhalb von B = 1 + A²', () => {
    const rows = bifurcation(1, 1.2, 3.2, 6);
    expect(rows[0]!.high - rows[0]!.low).toBeLessThan(0.01);
    expect(rows.at(-1)!.high - rows.at(-1)!.low).toBeGreaterThan(1);
  });
});
