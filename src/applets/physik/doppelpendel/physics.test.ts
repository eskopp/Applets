import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PARAMS,
  derivative,
  divergence,
  energy,
  lyapunovFit,
  normalModes,
  positions,
  separation,
  step,
  type Params,
  type State,
} from './physics';

function run(p: Params, start: State, time: number, dt = 0.001) {
  let state = start;
  const states: State[] = [state];
  for (let i = 0; i < Math.round(time / dt); i += 1) {
    state = step(p, state, dt);
    states.push(state);
  }
  return states;
}

describe('Bewegungsgleichungen', () => {
  it('im Gleichgewicht (beide Stangen nach unten) wirkt keine Beschleunigung', () => {
    const d = derivative(DEFAULT_PARAMS, [0, 0, 0, 0]);
    expect(d[1]).toBeCloseTo(0, 12);
    expect(d[3]).toBeCloseTo(0, 12);
  });

  it('bei m2 → 0 verhält sich die erste Masse wie ein einfaches Pendel', () => {
    const p: Params = { ...DEFAULT_PARAMS, m2: 1e-9 };
    const d = derivative(p, [0.5, 0, 0.1, 0]);
    expect(d[1]).toBeCloseTo((-p.g / p.l1) * Math.sin(0.5), 6);
  });

  it('Kleinwinkelnäherung: gleiche Massen und Längen schwingen mit (2 ∓ √2) g/l', () => {
    const p = DEFAULT_PARAMS;
    const [slow, fast] = normalModes(p.g, p.l1);
    // Gleichphasige Mode: θ2 = √2 θ1 für ω_langsam, gegenphasige Mode: θ2 = −√2 θ1.
    const amplitude = 1e-4;
    const states = run(p, [amplitude, 0, Math.SQRT2 * amplitude, 0], 12, 0.001);
    const crossings: number[] = [];
    states.forEach((s, i) => {
      const before = states[i - 1];
      if (before && before[0] < 0 && s[0] >= 0) crossings.push(i * 0.001);
    });
    const period = (crossings.at(-1)! - crossings[0]!) / (crossings.length - 1);
    expect((2 * Math.PI) / period).toBeCloseTo(slow, 2);
    const fastStates = run(p, [amplitude, 0, -Math.SQRT2 * amplitude, 0], 6, 0.0005);
    const fastCross: number[] = [];
    fastStates.forEach((s, i) => {
      const before = fastStates[i - 1];
      if (before && before[0] < 0 && s[0] >= 0) fastCross.push(i * 0.0005);
    });
    const fastPeriod = (fastCross.at(-1)! - fastCross[0]!) / (fastCross.length - 1);
    expect((2 * Math.PI) / fastPeriod).toBeCloseTo(fast, 2);
  });
});

describe('Erhaltungssätze und Numerik', () => {
  it('die Energie bleibt über 20 s erhalten, auch bei chaotischer Bewegung', () => {
    const start: State = [(2 * Math.PI) / 3, 0, -Math.PI / 2, 0];
    const e0 = energy(DEFAULT_PARAMS, start).total;
    const states = run(DEFAULT_PARAMS, start, 20, 0.001);
    const drift =
      Math.max(...states.map((s) => Math.abs(energy(DEFAULT_PARAMS, s).total - e0))) / Math.abs(e0);
    expect(drift).toBeLessThan(1e-6);
  });

  it('Zeitumkehr: nach Vorwärts- und Rückwärtslauf ist der Anfangszustand fast erreicht', () => {
    const start: State = [1, 0, 0.5, 0];
    const forward = run(DEFAULT_PARAMS, start, 3, 0.001).at(-1)!;
    const reversed: State = [forward[0], -forward[1], forward[2], -forward[3]];
    const back = run(DEFAULT_PARAMS, reversed, 3, 0.001).at(-1)!;
    expect(back[0]).toBeCloseTo(start[0], 6);
    expect(back[2]).toBeCloseTo(start[2], 6);
  });

  it('die Positionen sind mit den Stangenlängen verträglich', () => {
    const { x1, y1, x2, y2 } = positions(DEFAULT_PARAMS, [0.7, 0, -1.2, 0]);
    expect(Math.hypot(x1, y1)).toBeCloseTo(1, 12);
    expect(Math.hypot(x2 - x1, y2 - y1)).toBeCloseTo(1, 12);
  });
});

describe('Chaos', () => {
  it('bei großer Auslenkung wächst ein winziger Unterschied stark an', () => {
    const a: State = [(2 * Math.PI) / 3, 0, -Math.PI / 2, 0];
    const b: State = [a[0] + 1e-8, 0, a[2], 0];
    const samples = divergence(DEFAULT_PARAMS, a, b, 25);
    expect(samples.at(-1)!.distance).toBeGreaterThan(1e-3 * samples[0]!.distance * 1e5);
    const lambda = lyapunovFit(samples, 2, 15)!;
    expect(lambda).toBeGreaterThan(0.3);
  });

  it('bei kleiner Auslenkung bleibt der Unterschied klein (regulär)', () => {
    const a: State = [0.05, 0, 0.03, 0];
    const b: State = [a[0] + 1e-8, 0, a[2], 0];
    const samples = divergence(DEFAULT_PARAMS, a, b, 25);
    expect(samples.at(-1)!.distance).toBeLessThan(1e-5);
  });

  it('der Abstand berücksichtigt die Periodizität der Winkel', () => {
    expect(separation([0, 0, 0, 0], [2 * Math.PI, 0, 0, 0])).toBeCloseTo(0, 12);
  });
});
