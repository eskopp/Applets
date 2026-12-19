import { describe, expect, it } from 'vitest';
import {
  averagedTransmission,
  barrierTransmission,
  crankNicolson,
  density,
  expectations,
  gaussianPacket,
  harmonicEnergy,
  infiniteWellEnergy,
  lowestStates,
  makeGrid,
  norm,
  potential,
  probabilityRight,
} from './schroedinger';

describe('Stationäre Zustände', () => {
  it('harmonischer Oszillator: E_n = n + 1/2', () => {
    const grid = makeGrid(9, 900);
    const states = lowestStates(grid, potential('harmonic', { depth: 0, width: 0 }), 6);
    states.forEach((state, n) =>
      expect(Math.abs(state.energy - harmonicEnergy(n))).toBeLessThan(2e-3),
    );
  });

  it('unendlich hoher Topf der Breite 6: E_n = n²π²/(2 w²)', () => {
    const grid = makeGrid(3, 600);
    const states = lowestStates(grid, potential('infinite', { depth: 0, width: 0 }), 5);
    states.forEach((state, index) =>
      expect(Math.abs(state.energy / infiniteWellEnergy(index + 1, 6) - 1)).toBeLessThan(2e-4),
    );
  });

  it('die Zustände sind normiert, orthogonal und haben abwechselnd gerade und ungerade Parität', () => {
    const grid = makeGrid(9, 600);
    const states = lowestStates(grid, potential('harmonic', { depth: 0, width: 0 }), 4);
    const overlap = (a: Float64Array, b: Float64Array) =>
      a.reduce((sum, value, j) => sum + value * b[j]!, 0) * grid.h;
    states.forEach((a, i) => {
      expect(overlap(a.psi, a.psi)).toBeCloseTo(1, 10);
      states
        .slice(i + 1)
        .forEach((b) => expect(Math.abs(overlap(a.psi, b.psi))).toBeLessThan(1e-8));
      const mirrored = Array.from(a.psi).reverse();
      const sign = i % 2 === 0 ? 1 : -1;
      a.psi.forEach((value, j) => expect(value).toBeCloseTo(sign * mirrored[j]!, 8));
    });
  });

  it('Knotenzahl des n-ten Zustands ist n', () => {
    const grid = makeGrid(9, 600);
    const states = lowestStates(grid, potential('harmonic', { depth: 0, width: 0 }), 5);
    states.forEach((state, n) => {
      let nodes = 0;
      let last = 0;
      for (const value of state.psi) {
        if (Math.abs(value) < 1e-6) continue;
        if (last !== 0 && Math.sign(value) !== last) nodes += 1;
        last = Math.sign(value);
      }
      expect(nodes).toBe(n);
    });
  });

  it('Doppelmulde: die beiden tiefsten Zustände liegen dicht beieinander (Tunnelaufspaltung)', () => {
    const grid = makeGrid(7, 700);
    const levels = lowestStates(grid, potential('double', { depth: 0, width: 0 }), 3).map(
      (state) => state.energy,
    );
    const [g0, g1, g2] = levels as [number, number, number];
    expect(g1 - g0).toBeGreaterThan(0);
    expect(g1 - g0).toBeLessThan(0.3 * (g2 - g1));
  });

  it('endlicher Topf: Grundzustand liegt unter dem Rand 0 und über dem Topfboden', () => {
    const grid = makeGrid(14, 700);
    const [ground] = lowestStates(grid, potential('finite', { depth: 5, width: 4 }), 1);
    expect(ground!.energy).toBeLessThan(0);
    expect(ground!.energy).toBeGreaterThan(-5);
  });
});

describe('Zeitentwicklung', () => {
  const free = potential('barrier', { depth: 0, width: 1 });

  it('die Norm bleibt erhalten (unitär)', () => {
    const grid = makeGrid(30, 1000);
    const wave = gaussianPacket(grid, -10, 1.5, 2);
    const step = crankNicolson(grid, potential('barrier', { depth: 3, width: 2 }), 0.01);
    const n0 = norm(wave, grid.h);
    for (let i = 0; i < 2000; i += 1) step(wave);
    expect(norm(wave, grid.h)).toBeCloseTo(n0, 10);
  });

  it('das freie Paket bewegt sich mit der Gruppengeschwindigkeit k0 und der Impuls bleibt k0', () => {
    const grid = makeGrid(30, 1200);
    const wave = gaussianPacket(grid, -10, 1.5, 2);
    const step = crankNicolson(grid, free, 0.005);
    for (let i = 0; i < 2000; i += 1) step(wave);
    const result = expectations(grid, free, wave);
    // Die numerische Dispersion des Gitters (k h = 0,1) ändert die Gruppengeschwindigkeit um etwa 0,4 %.
    expect(Math.abs(result.x - (-10 + 2 * 10))).toBeLessThan(0.1);
    expect(Math.abs(result.p - 2)).toBeLessThan(0.01);
  });

  it('das freie Paket zerfließt mit σ(t) = σ₀ √(1 + (t/(2σ₀²))²)', () => {
    const grid = makeGrid(40, 1600);
    const sigma = 1;
    const wave = gaussianPacket(grid, 0, sigma, 0);
    const step = crankNicolson(grid, free, 0.005);
    const t = 6;
    for (let i = 0; i < t / 0.005; i += 1) step(wave);
    expect(
      expectations(grid, free, wave).sigmaX /
        (sigma * Math.sqrt(1 + (t / (2 * sigma * sigma)) ** 2)),
    ).toBeCloseTo(1, 2);
  });

  it('die Energie bleibt erhalten', () => {
    const grid = makeGrid(30, 1000);
    const v = potential('barrier', { depth: 3, width: 2 });
    const wave = gaussianPacket(grid, -10, 1.5, 2);
    const e0 = expectations(grid, v, wave).energy;
    const step = crankNicolson(grid, v, 0.005);
    for (let i = 0; i < 1000; i += 1) step(wave);
    expect(expectations(grid, v, wave).energy / e0).toBeCloseTo(1, 3);
  });

  it('ein stationärer Zustand ändert seine Dichte nicht', () => {
    const grid = makeGrid(9, 700);
    const v = potential('harmonic', { depth: 0, width: 0 });
    const [, first] = lowestStates(grid, v, 2) as [unknown, { psi: Float64Array }];
    const wave = { re: Float64Array.from(first.psi), im: new Float64Array(grid.n) };
    const before = density(wave);
    const step = crankNicolson(grid, v, 0.005);
    for (let i = 0; i < 1000; i += 1) step(wave);
    const after = density(wave);
    before.forEach((value, j) => expect(after[j]).toBeCloseTo(value, 4));
  });
});

describe('Tunneleffekt', () => {
  it('analytische Transmission: Grenzfälle', () => {
    expect(barrierTransmission(10, 0, 1)).toBeCloseTo(1, 12);
    expect(barrierTransmission(1, 5, 0)).toBeCloseTo(1, 12);
    expect(barrierTransmission(1, 100, 5)).toBeLessThan(1e-10);
    expect(barrierTransmission(6, 5, Math.PI / Math.sqrt(2 * 1))).toBeCloseTo(1, 10);
  });

  it('simulierte Transmission eines Wellenpakets stimmt mit dem über die Impulse gemittelten Wert überein', () => {
    const v0 = 3;
    const a = 1.2;
    const k0 = 2;
    const sigma = 3;
    const grid = makeGrid(60, 2400);
    const v = potential('barrier', { depth: v0, width: a });
    const wave = gaussianPacket(grid, -25, sigma, k0);
    const step = crankNicolson(grid, v, 0.01);
    for (let i = 0; i < 2600; i += 1) step(wave);
    const simulated = probabilityRight(grid, wave, 0);
    const expected = averagedTransmission(k0, sigma, v0, a);
    expect(simulated).toBeGreaterThan(0.05);
    expect(simulated).toBeLessThan(0.95);
    expect(Math.abs(simulated / expected - 1)).toBeLessThan(0.03);
  });
});
