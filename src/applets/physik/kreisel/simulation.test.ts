import { describe, expect, it } from 'vitest';
import { discTop, slowPrecessionRate } from './physics';
import { TopSimulation, type TopSetup } from './simulation';

const top = discTop(1, 0.1, 0.1, 9.81);
const omega3 = 2 * Math.PI * 30;

function setup(theta0: number, phiDot0: number): TopSetup {
  return { top, omega3, theta0, phiDot0 };
}

describe('TopSimulation', () => {
  it('liefert bei gleichmäßiger Präzession konstanten Winkel und die gemessene Rate', () => {
    const theta0 = 1;
    const rate = slowPrecessionRate(top, omega3, theta0)!;
    const sim = new TopSimulation(setup(theta0, rate));
    sim.advance(5);
    const snap = sim.snapshot();
    expect(snap.thetaMax - snap.thetaMin).toBeLessThan(1e-6);
    expect(snap.meanPrecession / rate).toBeCloseTo(1, 4);
  });

  it('erhält die Energie bei Nutation', () => {
    const sim = new TopSimulation(setup(Math.PI / 2, 0));
    sim.advance(5);
    const snap = sim.snapshot();
    expect(Math.abs(snap.energyDrift)).toBeLessThan(1e-6);
    expect(snap.thetaMax - snap.thetaMin).toBeGreaterThan(1e-3);
  });

  it('ist unabhängig von der Aufteilung der Zeit in Bilder', () => {
    const a = new TopSimulation(setup(1.2, 0));
    const b = new TopSimulation(setup(1.2, 0));
    a.advance(2);
    for (let i = 0; i < 200; i += 1) b.advance(0.01);
    expect(b.snapshot().state.theta).toBeCloseTo(a.snapshot().state.theta, 6);
  });

  it('reset stellt den Anfangszustand wieder her', () => {
    const sim = new TopSimulation(setup(1.2, 0));
    sim.advance(1);
    sim.reset();
    expect(sim.snapshot().time).toBe(0);
    expect(sim.snapshot().state.theta).toBe(1.2);
    expect(sim.samples).toHaveLength(1);
  });
});
