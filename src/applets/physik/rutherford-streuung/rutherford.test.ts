import { describe, expect, it } from 'vitest';
import {
  TARGETS,
  closestApproach,
  closestApproachHeadOn,
  differentialCrossSection,
  histogram,
  impactParameter,
  nuclearRadius,
  rutherfordLimitEnergy,
  sampleAngles,
  scatteringAngle,
  trajectory,
} from './rutherford';

function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

describe('Formeln', () => {
  it('α-Teilchen von 5,5 MeV auf Gold nähert sich zentral bis 41 fm', () => {
    expect(closestApproachHeadOn(2, 79, 5.5)).toBeCloseTo(41.36, 1);
  });

  it('Streuwinkel: b = d/2 ergibt 90°, b → 0 rückwärts, b → ∞ vorwärts', () => {
    expect(scatteringAngle(10, 5)).toBeCloseTo(Math.PI / 2, 12);
    expect(scatteringAngle(10, 1e-9)).toBeCloseTo(Math.PI, 6);
    expect(scatteringAngle(10, 1e9)).toBeCloseTo(0, 6);
  });

  it('Stoßparameter ist die Umkehrung des Streuwinkels', () => {
    for (const theta of [0.2, 1, 2.5])
      expect(scatteringAngle(7, impactParameter(7, theta))).toBeCloseTo(theta, 12);
  });

  it('kleinster Abstand: bei b = 0 gleich d, bei großem b ungefähr b', () => {
    expect(closestApproach(10, 0)).toBeCloseTo(10, 12);
    expect(closestApproach(10, 1000) / 1000).toBeCloseTo(1, 1);
    expect(closestApproach(10, 1000)).toBeCloseTo(1005, 0);
  });

  it('der Wirkungsquerschnitt fällt wie 1/sin⁴(θ/2)', () => {
    const ratio = differentialCrossSection(10, 0.5) / differentialCrossSection(10, 1);
    expect(ratio).toBeCloseTo((Math.sin(0.5) / Math.sin(0.25)) ** 4, 12);
    expect(
      differentialCrossSection(10, Math.PI) / differentialCrossSection(10, Math.PI / 2),
    ).toBeCloseTo(0.25, 12);
  });

  it('Gültigkeitsgrenze: Rutherford gilt bei Gold bis etwa 24 MeV, bei Beryllium schon ab sehr viel weniger', () => {
    const gold = TARGETS[0]!;
    const radius = nuclearRadius(gold.massNumber) + nuclearRadius(4);
    expect(rutherfordLimitEnergy(2, gold.z, radius)).toBeGreaterThan(20);
    const beryllium = TARGETS[4]!;
    expect(
      rutherfordLimitEnergy(2, beryllium.z, nuclearRadius(beryllium.massNumber) + nuclearRadius(4)),
    ).toBeLessThan(5);
  });
});

describe('Numerische Bahn gegen die Formel', () => {
  it.each([0.1, 0.3, 0.5, 1, 2, 5])('Stoßparameter %f d', (b) => {
    const result = trajectory(b, 400);
    expect(result.angle).toBeCloseTo(scatteringAngle(1, b), 2);
  });

  it('der kleinste Abstand der Bahn stimmt mit der Formel überein', () => {
    for (const b of [0.2, 1]) {
      expect(trajectory(b, 200).minimumDistance / closestApproach(1, b)).toBeCloseTo(1, 2);
    }
  });

  it('Drehimpuls und Energie bleiben erhalten', () => {
    const result = trajectory(0.8, 300);
    expect(result.finalAngularMomentum).toBeCloseTo(-0.8, 4);
    // E = v²/2 + 1/(2r): Start und Ende liegen bei fast gleichem r, also ist auch v am Ende wieder 1.
    const end = result.points.at(-1)!;
    const startPoint = result.points[0]!;
    expect(
      Math.abs(Math.hypot(end.x, end.y) - Math.hypot(startPoint.x, startPoint.y)),
    ).toBeLessThan(5);
    expect(result.finalSpeed ** 2).toBeCloseTo(1, 4);
  });
});

describe('Statistik eines Strahls', () => {
  it('der Anteil mit Ablenkung über 90° ist (d/2)² / B²', () => {
    const d = 1;
    const B = 10;
    const angles = sampleAngles(d, B, 200000, seeded(5));
    const fraction = angles.filter((a) => a > Math.PI / 2).length / angles.length;
    expect(fraction).toBeCloseTo((d / 2) ** 2 / B ** 2, 3);
  });

  it('das Histogramm pro Raumwinkel folgt 1/sin⁴(θ/2) innerhalb der statistischen Unsicherheit', () => {
    const d = 1;
    const B = 3;
    const bins = histogram(sampleAngles(d, B, 400000, seeded(9)), d, B, 18);
    for (const bin of bins.slice(2, 14)) {
      const sigma = Math.sqrt(bin.count) / bin.count;
      expect(Math.abs(bin.perSolidAngle / bin.expected - 1)).toBeLessThan(5 * sigma + 1e-9);
    }
  });
});
