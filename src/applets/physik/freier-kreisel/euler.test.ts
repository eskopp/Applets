import { describe, expect, it } from 'vitest';
import {
  angularMomentumMagnitude,
  angularMomentumSpace,
  cuboidInertia,
  instabilityRate,
  intermediateAxis,
  rotationalEnergy,
  stableFrequency,
  step,
  symmetricPrecession,
  type Inertia,
  type State,
} from './euler';

const body: Inertia = { i1: 1, i2: 2, i3: 3 };

function run(inertia: Inertia, start: State, time: number, dt = 0.001) {
  const states: State[] = [start];
  let state = start;
  for (let i = 0; i < Math.round(time / dt); i += 1) {
    state = step(inertia, state, dt);
    states.push(state);
  }
  return states;
}

const spin = (axis: 0 | 1 | 2, omega: number, perturbation: number): State => {
  const w: [number, number, number] = [perturbation, perturbation, perturbation];
  w[axis] = omega;
  return [w[0], w[1], w[2], 1, 0, 0, 0];
};

describe('Erhaltungssätze', () => {
  it('Energie, Drehimpulsbetrag und Quaternionsnorm bleiben erhalten', () => {
    const start = spin(1, 3, 0.05);
    const states = run(body, start, 30);
    const e0 = rotationalEnergy(body, start);
    const l0 = angularMomentumMagnitude(body, start);
    for (const s of states.filter((_, i) => i % 500 === 0)) {
      expect(Math.abs(rotationalEnergy(body, s) - e0) / e0).toBeLessThan(1e-9);
      expect(Math.abs(angularMomentumMagnitude(body, s) - l0) / l0).toBeLessThan(1e-9);
      expect(Math.hypot(s[3], s[4], s[5], s[6])).toBeCloseTo(1, 12);
    }
  });

  it('der Drehimpuls im Raumsystem ist konstant (Betrag und Richtung)', () => {
    const start: State = [0.4, 2, 0.3, 0.9238795, 0.3826834, 0, 0];
    const states = run(body, start, 20);
    const first = angularMomentumSpace(body, states[0]!);
    for (const s of states.filter((_, i) => i % 1000 === 0)) {
      const l = angularMomentumSpace(body, s);
      for (let k = 0; k < 3; k += 1) expect(l[k]).toBeCloseTo(first[k]!, 6);
    }
  });
});

describe('Stabilität der Hauptachsen', () => {
  const small = 1e-3;
  const spread = (axis: 0 | 1 | 2, time: number) => {
    const states = run(body, spin(axis, 3, small), time, 0.002);
    const others = [0, 1, 2].filter((k) => k !== axis);
    return Math.max(
      ...states.map((s) => Math.max(...others.map((k) => Math.abs(s[k as 0 | 1 | 2])))),
    );
  };

  it('Drehung um die kleinste und die größte Achse ist stabil: die Störung bleibt klein', () => {
    expect(spread(0, 40)).toBeLessThan(0.05);
    expect(spread(2, 40)).toBeLessThan(0.05);
  });

  it('Drehung um die mittlere Achse ist labil: die Störung wächst auf die Größenordnung der Drehung', () => {
    expect(spread(1, 40)).toBeGreaterThan(1);
  });

  it('die Wachstumsrate stimmt mit λ = ω √((I2−I1)(I3−I2)/(I1 I3)) überein', () => {
    const omega = 3;
    const perturbation = 1e-8;
    const dt = 0.001;
    const states = run(body, spin(1, omega, perturbation), 12, dt);
    const lambda = instabilityRate(body, omega);
    const amplitude = (s: State) => Math.hypot(s[0], s[2]);
    const t1 = 4;
    const t2 = 9;
    const a1 = amplitude(states[Math.round(t1 / dt)]!);
    const a2 = amplitude(states[Math.round(t2 / dt)]!);
    expect(Math.log(a2 / a1) / (t2 - t1)).toBeCloseTo(lambda, 1);
  });

  it('Schwingungsfrequenz der Störung um eine stabile Achse', () => {
    const omega = 4;
    const states = run(body, spin(2, omega, 1e-4), 20, 0.0005);
    const crossings: number[] = [];
    states.forEach((s, i) => {
      const before = states[i - 1];
      if (before && before[0] < 0 && s[0] >= 0) crossings.push(i * 0.0005);
    });
    const period = (crossings.at(-1)! - crossings[0]!) / (crossings.length - 1);
    expect((2 * Math.PI) / period).toBeCloseTo(stableFrequency(body, 2, omega), 2);
  });
});

describe('Symmetrischer Kreisel und Quader', () => {
  it('Präzession im Körpersystem mit Ω = (I3 − I1)/I1 · ω3', () => {
    const inertia: Inertia = { i1: 1, i2: 1, i3: 2 };
    const omega3 = 5;
    const states = run(inertia, [0.1, 0, omega3, 1, 0, 0, 0], 10, 0.0005);
    const rate = symmetricPrecession(1, 2, omega3);
    const t = 1.3;
    const s = states[Math.round(t / 0.0005)]!;
    expect(s[0]).toBeCloseTo(0.1 * Math.cos(rate * t), 4);
    expect(s[1]).toBeCloseTo(0.1 * Math.sin(rate * t), 4);
    expect(s[2]).toBeCloseTo(omega3, 9);
  });

  it('Quader: Trägheitsmomente und mittlere Achse', () => {
    const inertia = cuboidInertia(12, 1, 2, 3);
    expect(inertia.i1).toBeCloseTo(13, 12);
    expect(inertia.i2).toBeCloseTo(10, 12);
    expect(inertia.i3).toBeCloseTo(5, 12);
    expect(intermediateAxis(inertia)).toBe(1);
    expect(intermediateAxis({ i1: 5, i2: 1, i3: 3 })).toBe(2);
  });
});
