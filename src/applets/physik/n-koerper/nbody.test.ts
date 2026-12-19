import { describe, expect, it } from 'vitest';
import {
  PRESETS,
  angularMomentum,
  centerOfMass,
  clone,
  cluster,
  step,
  totalEnergy,
  totalMomentum,
  type Body,
  type Integrator,
} from './nbody';

const preset = (id: string) => PRESETS.find((p) => p.id === id)!;

function run(bodies: Body[], dt: number, time: number, integrator: Integrator, softening = 0) {
  const steps = Math.round(time / dt);
  for (let i = 0; i < steps; i += 1) step(bodies, dt, integrator, softening);
}

function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

describe('Zwei Körper (Kepler)', () => {
  const kepler = preset('kepler');

  it('Umlaufdauer 2π/√(G M)', () => {
    const bodies = clone(kepler.bodies);
    const period = kepler.period!;
    const start = { x: bodies[1]!.x - bodies[0]!.x, y: bodies[1]!.y - bodies[0]!.y };
    run(bodies, period / 2000, period, 'rk4');
    const end = { x: bodies[1]!.x - bodies[0]!.x, y: bodies[1]!.y - bodies[0]!.y };
    expect(end.x).toBeCloseTo(start.x, 5);
    expect(end.y).toBeCloseTo(start.y, 5);
  });

  it('Leapfrog hält die Energie über viele Umläufe', () => {
    const bodies = clone(kepler.bodies);
    const e0 = totalEnergy(bodies);
    run(bodies, 0.001, 10 * kepler.period!, 'leapfrog');
    expect(Math.abs((totalEnergy(bodies) - e0) / e0)).toBeLessThan(1e-3);
  });

  it('das explizite Euler-Verfahren verliert Energie nicht, es gewinnt sie (Bahn spiralt nach außen)', () => {
    const bodies = clone(kepler.bodies);
    const e0 = totalEnergy(bodies);
    run(bodies, 0.002, 5 * kepler.period!, 'euler');
    expect(totalEnergy(bodies)).toBeGreaterThan(e0 * 0.9 + Math.abs(e0) * 0.1);
    const drift = Math.abs((totalEnergy(bodies) - e0) / e0);
    const better = clone(kepler.bodies);
    run(better, 0.002, 5 * kepler.period!, 'leapfrog');
    expect(drift).toBeGreaterThan(10 * Math.abs((totalEnergy(better) - e0) / e0));
  });

  it('Impuls, Schwerpunkt und Drehimpuls bleiben erhalten', () => {
    const bodies = clone(preset('ellipse').bodies);
    const l0 = angularMomentum(bodies);
    run(bodies, 0.0005, 2, 'rk4');
    const [px, py] = totalMomentum(bodies);
    expect(Math.abs(px)).toBeLessThan(1e-9);
    expect(Math.abs(py)).toBeLessThan(1e-9);
    const [cx, cy] = centerOfMass(bodies);
    expect(Math.abs(cx)).toBeLessThan(1e-9);
    expect(Math.abs(cy)).toBeLessThan(1e-9);
    expect(Math.abs((angularMomentum(bodies) - l0) / l0)).toBeLessThan(1e-9);
  });

  it('zweites Keplersches Gesetz: der Flächensatz r × v ist entlang der Bahn konstant', () => {
    const bodies = clone(preset('ellipse').bodies);
    const areaRate = () => {
      const x = bodies[1]!.x - bodies[0]!.x;
      const y = bodies[1]!.y - bodies[0]!.y;
      const vx = bodies[1]!.vx - bodies[0]!.vx;
      const vy = bodies[1]!.vy - bodies[0]!.vy;
      return (x * vy - y * vx) / 2;
    };
    const first = areaRate();
    for (let i = 0; i < 20; i += 1) {
      run(bodies, 0.0002, 0.05, 'rk4');
      expect(Math.abs(areaRate() / first - 1)).toBeLessThan(1e-8);
    }
  });
});

describe('Drei Körper', () => {
  it('die Acht kehrt nach einer Periode zum Start zurück', () => {
    const eight = preset('eight');
    const bodies = clone(eight.bodies);
    run(bodies, eight.period! / 6000, eight.period!, 'rk4');
    eight.bodies.forEach((start, i) => {
      expect(bodies[i]!.x).toBeCloseTo(start.x, 3);
      expect(bodies[i]!.y).toBeCloseTo(start.y, 3);
    });
  });

  it('Energie, Impuls und Drehimpuls der Acht', () => {
    const bodies = clone(preset('eight').bodies);
    const e0 = totalEnergy(bodies);
    run(bodies, 0.001, 20, 'rk4');
    expect(Math.abs((totalEnergy(bodies) - e0) / e0)).toBeLessThan(1e-8);
    expect(Math.abs(totalMomentum(bodies)[0])).toBeLessThan(1e-9);
    expect(Math.abs(angularMomentum(bodies))).toBeLessThan(1e-9);
  });

  it('das Lagrange-Dreieck bleibt anfangs ein gleichseitiges Dreieck', () => {
    const bodies = clone(preset('lagrange').bodies);
    run(bodies, 0.001, 3, 'rk4');
    const side = (i: number, j: number) =>
      Math.hypot(bodies[i]!.x - bodies[j]!.x, bodies[i]!.y - bodies[j]!.y);
    expect(side(0, 1)).toBeCloseTo(Math.sqrt(3), 4);
    expect(side(1, 2)).toBeCloseTo(Math.sqrt(3), 4);
    expect(side(0, 2)).toBeCloseTo(Math.sqrt(3), 4);
  });

  it('Pythagoräisches Problem: Start in Ruhe, Gesamtimpuls null, Energie negativ', () => {
    const bodies = preset('pythagorean').bodies;
    expect(bodies.every((b) => b.vx === 0 && b.vy === 0)).toBe(true);
    expect(totalEnergy(bodies)).toBeLessThan(0);
    expect(Math.abs(totalMomentum(bodies)[0])).toBeLessThan(1e-12);
  });
});

describe('Haufen und Glättung', () => {
  it('ein Haufen hat Schwerpunkt und Impuls null', () => {
    const bodies = cluster(12, seeded(3));
    expect(bodies).toHaveLength(12);
    expect(Math.abs(centerOfMass(bodies)[0])).toBeLessThan(1e-12);
    expect(Math.abs(totalMomentum(bodies)[1])).toBeLessThan(1e-12);
  });

  it('die Glättung begrenzt die Beschleunigung bei sehr kleinem Abstand', () => {
    const bodies: Body[] = [
      { mass: 1, x: 0, y: 0, vx: 0, vy: 0 },
      { mass: 1, x: 1e-6, y: 0, vx: 0, vy: 0 },
    ];
    step(bodies, 0.001, 'leapfrog', 0.05);
    expect(Number.isFinite(bodies[0]!.vx)).toBe(true);
    expect(Math.abs(bodies[0]!.vx)).toBeLessThan(1);
  });
});
