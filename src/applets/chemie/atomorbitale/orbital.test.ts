import { describe, expect, it } from 'vitest';
import {
  angular,
  energyEv,
  laguerre,
  meanRadius,
  orbitalName,
  radial,
  radialDensity,
  radialNodes,
  sampleOrbital,
  seededRandom,
} from './orbital';

function integrate(f: (x: number) => number, a: number, b: number, steps = 20000): number {
  const h = (b - a) / steps;
  let sum = 0.5 * (f(a) + f(b));
  for (let i = 1; i < steps; i += 1) sum += f(a + i * h);
  return sum * h;
}

const states: [number, number][] = [];
for (let n = 1; n <= 5; n += 1) for (let l = 0; l < n; l += 1) states.push([n, l]);

describe('Radialteil', () => {
  it('1s ist 2 exp(-r)', () => {
    for (const r of [0, 0.5, 1, 3]) expect(radial(1, 0, r)).toBeCloseTo(2 * Math.exp(-r), 12);
  });

  it('2p ist r exp(-r/2) / (2 sqrt 6)', () => {
    for (const r of [0.5, 2, 7]) {
      expect(radial(2, 1, r)).toBeCloseTo((r * Math.exp(-r / 2)) / (2 * Math.sqrt(6)), 12);
    }
  });

  it.each(states)('n=%i l=%i ist auf 1 normiert', (n, l) => {
    expect(integrate((r) => radialDensity(n, l, r), 0, n * (2 * n + 30))).toBeCloseTo(1, 4);
  });

  it.each(states)('n=%i l=%i hat <r> = (3n² - l(l+1))/2', (n, l) => {
    const mean = integrate((r) => r * radialDensity(n, l, r), 0, n * (2 * n + 30));
    expect(mean / meanRadius(n, l)).toBeCloseTo(1, 4);
  });

  it.each(states)('n=%i l=%i hat n-l-1 radiale Knoten', (n, l) => {
    let changes = 0;
    let last = Math.sign(radial(n, l, 1e-3));
    for (let i = 1; i < 6000; i += 1) {
      const value = Math.sign(radial(n, l, (i * n * (2 * n + 30)) / 6000));
      if (value !== 0 && last !== 0 && value !== last) changes += 1;
      if (value !== 0) last = value;
    }
    expect(changes).toBe(radialNodes(n, l));
  });

  it('1s und 2s sind zueinander orthogonal', () => {
    expect(integrate((r) => r * r * radial(1, 0, r) * radial(2, 0, r), 0, 60)).toBeCloseTo(0, 5);
  });

  it('Laguerre-Polynom L_2^0(x) = 1 - 2x + x²/2', () => {
    expect(laguerre(2, 0, 3)).toBeCloseTo(1 - 6 + 4.5, 12);
  });
});

describe('Winkelteil', () => {
  const pairs: [number, number][] = [];
  for (let l = 0; l <= 3; l += 1) for (let m = -l; m <= l; m += 1) pairs.push([l, m]);

  function overlap(l1: number, m1: number, l2: number, m2: number): number {
    const steps = 320;
    let sum = 0;
    for (let i = 0; i < steps; i += 1) {
      const cosTheta = -1 + (2 * (i + 0.5)) / steps;
      for (let j = 0; j < 2 * steps; j += 1) {
        const phi = (2 * Math.PI * (j + 0.5)) / (2 * steps);
        sum += angular(l1, m1, cosTheta, phi) * angular(l2, m2, cosTheta, phi);
      }
    }
    return (sum * (2 / steps) * (2 * Math.PI)) / (2 * steps);
  }

  it.each(pairs)('Y(l=%i, m=%i) ist auf 1 normiert', (l, m) => {
    expect(overlap(l, m, l, m)).toBeCloseTo(1, 3);
  });

  it('verschiedene Funktionen sind orthogonal', () => {
    for (const [l1, m1] of pairs) {
      for (const [l2, m2] of pairs) {
        if (l1 === l2 && m1 === m2) continue;
        expect(Math.abs(overlap(l1, m1, l2, m2))).toBeLessThan(2e-3);
      }
    }
  });

  it('p_z ist proportional zu cos(theta), d_z² hat die Nullstelle bei cos² = 1/3', () => {
    expect(angular(1, 0, 0.6, 1)).toBeCloseTo(Math.sqrt(3 / (4 * Math.PI)) * 0.6, 12);
    expect(angular(2, 0, Math.sqrt(1 / 3), 0)).toBeCloseTo(0, 12);
  });
});

describe('Energie und Namen', () => {
  it('Grundzustand -13,6057 eV, n=2 ein Viertel davon', () => {
    expect(energyEv(1)).toBeCloseTo(-13.6057, 4);
    expect(energyEv(2)).toBeCloseTo(-13.6057 / 4, 4);
  });
  it('benennt reelle Orbitale', () => {
    expect(orbitalName(3, 2, 0)).toBe('3d (z²)');
    expect(orbitalName(2, 1, 1)).toBe('2p (x)');
    expect(orbitalName(1, 0, 0)).toBe('1s');
  });
});

describe('Stichprobe', () => {
  it.each([
    [1, 0, 0],
    [2, 1, 0],
    [3, 2, 1],
  ])('mittlerer Abstand (n=%i, l=%i, m=%i) passt zu <r>', (n, l, m) => {
    const points = sampleOrbital(n, l, m, 20000, seededRandom(42));
    const mean = points.reduce((sum, p) => sum + p.r, 0) / points.length;
    expect(mean / meanRadius(n, l)).toBeCloseTo(1, 1);
  });

  it('s-Orbital hat nur ein Vorzeichen, p-Orbital zwei gleich große Hälften', () => {
    const s = sampleOrbital(1, 0, 0, 2000, seededRandom(1));
    expect(s.every((p) => p.sign === 1)).toBe(true);
    const p = sampleOrbital(2, 1, 0, 20000, seededRandom(2));
    const upper = p.filter((point) => point.z > 0).length / p.length;
    expect(upper).toBeGreaterThan(0.47);
    expect(upper).toBeLessThan(0.53);
    expect(p.filter((point) => point.sign > 0).every((point) => point.z > 0)).toBe(true);
  });
});
