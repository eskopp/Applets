import { describe, expect, it } from 'vitest';
import {
  GRAVITY,
  add,
  angleBetween,
  angularMomentum,
  axisInBase,
  baseMatrix,
  constantTorque,
  cross,
  discMoment,
  dot,
  gimbalAngles,
  heavyTorque,
  idealForces,
  innerAxisInBase,
  length,
  multiply,
  normalize,
  outerRateForPitch,
  precessionRate,
  rotationX,
  rotationZ,
  rotorAxisInBase,
  scale,
  stepAngularMomentum,
  transpose,
  type Vec3,
} from './gimbal';

const closeVec = (a: Vec3, b: Vec3, digits = 10) => {
  for (let i = 0; i < 3; i += 1) expect(a[i]).toBeCloseTo(b[i]!, digits);
};

describe('Drehmatrizen', () => {
  it('sind orthogonal mit Determinante 1', () => {
    const r = baseMatrix(0.7, -0.4, 1.1);
    const should = multiply(r, transpose(r));
    for (let i = 0; i < 3; i += 1)
      for (let j = 0; j < 3; j += 1) expect(should[i]![j]).toBeCloseTo(i === j ? 1 : 0, 12);
    expect(dot(r[0], cross(r[1], r[2]))).toBeCloseTo(1, 12);
  });

  it('Drehung um z dreht x nach y', () => {
    closeVec(multiplyVector(rotationZ(Math.PI / 2), [1, 0, 0]), [0, 1, 0]);
    expect(rotationX(Math.PI / 2)[2]![1]).toBeCloseTo(1, 12);
  });
});

describe('Kardanwinkel', () => {
  it('Hin- und Rückrechnung ergibt dieselbe Achse', () => {
    for (const [alpha, beta] of [
      [0.3, 0.2],
      [-2, 1.2],
      [3, -0.7],
    ] as const) {
      const axis = rotorAxisInBase(alpha, beta);
      expect(length(axis)).toBeCloseTo(1, 12);
      const angles = gimbalAngles(axis);
      closeVec(rotorAxisInBase(angles.alpha, angles.beta), axis);
    }
  });

  it('die Rotorachse steht senkrecht auf der Achse des inneren Rahmens', () => {
    for (const alpha of [0, 0.8, -2.2])
      expect(dot(rotorAxisInBase(alpha, 0.6), innerAxisInBase(alpha))).toBeCloseTo(0, 12);
  });

  it('der Ständer dreht sich, die Achse im Raum bleibt: ihre Richtung im Ständersystem folgt der Gegendrehung', () => {
    const axis = normalize([0.3, 0.8, 0.5]);
    const base = baseMatrix(0.4, 0.3, -0.2);
    const inBase = axisInBase(base, axis);
    closeVec(multiplyVector(base, inBase), axis);
  });

  it('Gimbal Lock: liegt die Rotorachse auf der äußeren Rahmenachse, verschwindet der Rand und α ist unbestimmt', () => {
    expect(gimbalAngles([0, 0, 1]).margin).toBeCloseTo(0, 12);
    expect(gimbalAngles([0, 0, 1]).beta).toBeCloseTo(Math.PI / 2, 12);
    expect(gimbalAngles([0, 1, 0]).margin).toBeCloseTo(1, 12);
  });

  it('die nötige Drehrate des äußeren Rahmens wächst bei der Annäherung an den Gimbal Lock stark an', () => {
    // Rotorachse im Raum leicht aus der y-z-Ebene gedreht. Der Ständer kippt um die x-Achse. Bei pitch = T + 90° liegt
    // die Achse (bis auf die kleine x-Komponente) auf der äußeren Rahmenachse.
    const tilt = (10 * Math.PI) / 180;
    const axis = normalize([0.02, Math.cos(tilt), Math.sin(tilt)]);
    const far = Math.abs(outerRateForPitch(axis, 0, tilt, 0, 1));
    const near = Math.abs(outerRateForPitch(axis, 0, tilt + Math.PI / 2, 0, 1));
    expect(far).toBeLessThan(2);
    expect(near).toBeGreaterThan(20);
    expect(near / far).toBeGreaterThan(20);
  });

  it('der Winkelsprung von α beim Durchgang durch den Gimbal Lock beträgt 180°', () => {
    const before = gimbalAngles(normalize([0.01, 0.0001, 1])).alpha;
    const after = gimbalAngles(normalize([-0.01, -0.0001, 1])).alpha;
    let jump = Math.abs(before - after);
    if (jump > Math.PI) jump = 2 * Math.PI - jump;
    expect(jump).toBeCloseTo(Math.PI, 1);
  });
});

function multiplyVector(m: ReturnType<typeof baseMatrix>, v: Vec3): Vec3 {
  return [dot(m[0], v), dot(m[1], v), dot(m[2], v)];
}

describe('Drehimpuls ohne und mit Drehmoment', () => {
  const spinMoment = discMoment(0.5, 0.08);
  const l0 = angularMomentum(spinMoment, 200, normalize([1, 0.5, 0.2]));

  it('ideal drehmomentfrei: Drehimpuls bleibt nach Betrag und Richtung konstant', () => {
    let l = l0;
    for (let i = 0; i < 20000; i += 1) l = stepAngularMomentum(l, constantTorque([0, 0, 0]), 0.01);
    closeVec(l, l0, 12);
  });

  it('konstantes Drehmoment: L(t) = L₀ + M t, dL/dt zeigt in Richtung von M', () => {
    const m: Vec3 = [0.01, -0.02, 0.005];
    let l = l0;
    const t = 8;
    const steps = 800;
    for (let i = 0; i < steps; i += 1) l = stepAngularMomentum(l, constantTorque(m), t / steps);
    closeVec(l, add(l0, scale(m, t)), 10);
  });

  it('ein Drehmoment senkrecht zur Achse dreht die Achse senkrecht zum Drehmoment, nicht in seine Richtung', () => {
    const axis: Vec3 = [0, 1, 0];
    const l = angularMomentum(spinMoment, 200, axis);
    const m: Vec3 = [0.01, 0, 0];
    const later = stepAngularMomentum(l, constantTorque(m), 1);
    expect(dot(later, [1, 0, 0])).toBeGreaterThan(0);
    expect(angleBetween(later, l)).toBeGreaterThan(0);
  });

  it('Zusatzgewicht: |L| bleibt erhalten, der Neigungswinkel bleibt, der Azimut läuft mit Ω = m g d/(I₃ ω₃)', () => {
    const mass = 0.1;
    const distance = 0.05;
    const omega = 200;
    const l0z = angularMomentum(spinMoment, omega, normalize([0.6, 0, 0.8]));
    let l = l0z;
    const rate = precessionRate(mass, distance, spinMoment * omega);
    const t = 10;
    const steps = 4000;
    for (let i = 0; i < steps; i += 1)
      l = stepAngularMomentum(l, heavyTorque(mass, distance), t / steps);
    expect(length(l) / length(l0z)).toBeCloseTo(1, 6);
    expect(l[2]! / length(l)).toBeCloseTo(0.8, 6);
    const azimuth = Math.atan2(l[1]!, l[0]!) - Math.atan2(l0z[1]!, l0z[0]!);
    expect(azimuth / (rate * t)).toBeCloseTo(1, 3);
  });

  it('der Zusatzgewicht-Kreisel ist ohne Gewicht (d = 0) wieder drehmomentfrei', () => {
    const l = stepAngularMomentum(l0, heavyTorque(0.1, 0), 5);
    closeVec(l, l0, 12);
  });
});

describe('Kräfte und Drehmomente im idealen Versuch', () => {
  it('die resultierende Kraft ist null, das Drehmoment um den Massenmittelpunkt ist null bei gleichmäßiger Lagerlast', () => {
    for (const axis of [
      [1, 0, 0],
      [0, 0.6, 0.8],
      [0.3, 0.3, 0.9],
    ] as const) {
      const f = idealForces(0.8, normalize(axis), 0.1);
      closeVec(f.force, [0, 0, 0], 12);
      closeVec(f.torque, [0, 0, 0], 12);
      expect(f.gravity[2]).toBeCloseTo(-0.8 * GRAVITY, 12);
    }
  });

  it('ungleiche Lagerlast erzeugt ein Drehmoment, die Kraftsumme bleibt null', () => {
    const f = idealForces(0.8, normalize([1, 0, 0]), 0.1, 0.1);
    closeVec(f.force, [0, 0, 0], 12);
    expect(length(f.torque)).toBeGreaterThan(0);
  });
});
