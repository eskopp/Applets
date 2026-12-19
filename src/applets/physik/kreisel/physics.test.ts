import { describe, expect, it } from 'vitest';
import {
  axisDirection,
  discTop,
  energy,
  eulerMatrix,
  mgl,
  momenta,
  simplePrecessionRate,
  slowPrecessionRate,
  step,
  steadyPrecessionRates,
  type Top,
  type TopState,
} from './physics';

const wheel: Top = { i1: 0.18, i3: 0.12, mass: 3, lever: 0.2, gravity: 9.81 };

function run(
  top: Top,
  omega3: number,
  theta0: number,
  phiDot0: number,
  duration: number,
  dt = 1e-3,
) {
  const { pPhi, pPsi } = momenta(top, omega3, theta0, phiDot0);
  let state: TopState = { theta: theta0, thetaDot: 0, phi: 0, psi: 0 };
  const thetas = [theta0];
  const energies = [energy(top, omega3, theta0, 0, phiDot0)];
  let last = phiDot0;
  for (let i = 0; i < Math.round(duration / dt); i += 1) {
    const next = step(top, omega3, pPhi, pPsi, state, dt);
    state = next;
    last = next.phiDot;
    thetas.push(next.theta);
    energies.push(energy(top, omega3, next.theta, next.thetaDot, next.phiDot));
  }
  return { state, thetas, energies, lastPhiDot: last };
}

const range = (values: number[]) => Math.max(...values) - Math.min(...values);

describe('schwerer symmetrischer Kreisel', () => {
  it('Beispielrad: m g l = 5,886 J und Präzession 1,56 rad/s bei 5 Umdrehungen pro Sekunde', () => {
    expect(mgl(wheel)).toBeCloseTo(5.886, 3);
    expect(simplePrecessionRate(wheel, 2 * Math.PI * 5)).toBeCloseTo(1.56, 2);
  });

  it('die Präzession halbiert sich bei doppelter Eigendrehung', () => {
    expect(simplePrecessionRate(wheel, 30) / simplePrecessionRate(wheel, 60)).toBeCloseTo(2, 12);
  });

  it('die exakte langsame Wurzel liegt dicht an der Näherung (I1 = 0,02, I3 = 0,01, 50 Hz, 40°)', () => {
    const top: Top = { i1: 0.02, i3: 0.01, mass: 1, lever: 0.1, gravity: 9.81 };
    expect(slowPrecessionRate(top, 2 * Math.PI * 50, (40 * Math.PI) / 180)).toBeCloseTo(0.3127, 4);
    expect(simplePrecessionRate(top, 2 * Math.PI * 50)).toBeCloseTo(0.3123, 4);
  });

  it('beide Wurzeln lösen die Bedingung der gleichmäßigen Präzession', () => {
    const theta = (60 * Math.PI) / 180;
    for (const x of steadyPrecessionRates(wheel, 80, theta)) {
      expect(wheel.i1 * Math.cos(theta) * x * x - wheel.i3 * 80 * x + mgl(wheel)).toBeCloseTo(0, 9);
    }
  });

  it('ohne reelle Lösung gibt es keine gleichmäßige Präzession', () => {
    expect(steadyPrecessionRates(wheel, 1, 0.2)).toEqual([]);
    expect(slowPrecessionRate(wheel, 1, 0.2)).toBeNull();
  });

  it('gleichmäßige Präzession hält den Winkel und läuft mit der berechneten Rate', () => {
    const omega3 = 80;
    const theta = (60 * Math.PI) / 180;
    const rate = slowPrecessionRate(wheel, omega3, theta)!;
    const result = run(wheel, omega3, theta, rate, 10);
    expect(range(result.thetas)).toBeLessThan(1e-6);
    expect(result.state.phi / 10 / rate).toBeCloseTo(1, 4);
    expect(rate / simplePrecessionRate(wheel, omega3)).toBeCloseTo(1, 1);
  });

  it('die Präzessionsrate hängt kaum vom Neigungswinkel ab', () => {
    const rates = [30, 60, 90].map((degrees) => {
      const theta = (degrees * Math.PI) / 180;
      const rate = slowPrecessionRate(wheel, 120, theta)!;
      return run(wheel, 120, theta, rate, 8).state.phi / 8;
    });
    const mean = rates.reduce((sum, r) => sum + r, 0) / rates.length;
    expect(range(rates) / mean).toBeLessThan(0.01);
  });

  it('die Energie bleibt bei Nutation erhalten, und der Winkel schwankt', () => {
    const result = run(wheel, 40, Math.PI / 2, 0, 6, 1 / 2000);
    const mean = result.energies.reduce((sum, e) => sum + e, 0) / result.energies.length;
    expect(range(result.energies) / Math.abs(mean)).toBeLessThan(1e-6);
    expect(range(result.thetas)).toBeGreaterThan(1e-3);
  });

  it('der aus der Ruhe gestartete Kreisel nutiert nur unterhalb des Startwinkels', () => {
    const result = run(wheel, 40, Math.PI / 2, 0, 3);
    expect(Math.min(...result.thetas)).toBeGreaterThanOrEqual(Math.PI / 2 - 1e-9);
    expect(result.thetas.at(-1)).toBeGreaterThan(Math.PI / 2 - 1e-9);
  });

  it('ohne Eigendrehung fällt der waagerecht gestartete Kreisel nach unten', () => {
    const result = run(wheel, 0, Math.PI / 2, 0, 0.6);
    expect(result.state.theta).toBeGreaterThan((120 * Math.PI) / 180);
  });

  it('das Drehmoment steht senkrecht auf der Figurenachse', () => {
    const axis = [1, 0, 0];
    const gravity = [0, 0, -1];
    const torque = [
      0.2 * axis[1]! * 3 * 9.81 * gravity[2]! - 0.2 * axis[2]! * 3 * 9.81 * gravity[1]!,
      0.2 * axis[2]! * 3 * 9.81 * gravity[0]! - 0.2 * axis[0]! * 3 * 9.81 * gravity[2]!,
      0,
    ];
    expect(torque[0]! * axis[0]! + torque[1]! * axis[1]! + torque[2]! * axis[2]!).toBeCloseTo(
      0,
      12,
    );
    expect(torque[1]).toBeCloseTo(5.886, 3);
  });

  it('die Euler-Matrix ist eine Drehung und ihre dritte Spalte ist die Figurenachse', () => {
    const r = eulerMatrix(0.7, 1.1, -0.4);
    for (let i = 0; i < 3; i += 1) {
      for (let j = 0; j < 3; j += 1) {
        const dot = r[i]![0]! * r[j]![0]! + r[i]![1]! * r[j]![1]! + r[i]![2]! * r[j]![2]!;
        expect(dot).toBeCloseTo(i === j ? 1 : 0, 12);
      }
    }
    const axis = axisDirection(0.7, 1.1);
    expect(r[0]![2]).toBeCloseTo(axis[0], 12);
    expect(r[1]![2]).toBeCloseTo(axis[1], 12);
    expect(r[2]![2]).toBeCloseTo(axis[2], 12);
  });

  it('das Scheibenmodell liefert I3 = m R²/2 und I1 = m R²/4 + m l²', () => {
    const top = discTop(2, 0.1, 0.3, 9.81);
    expect(top.i3).toBeCloseTo(0.01, 12);
    expect(top.i1).toBeCloseTo(0.005 + 0.18, 12);
  });
});
