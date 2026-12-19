import { describe, expect, it } from 'vitest';
import { exactPeriod, smallAnglePeriod, toRadians, type PendulumParams } from './physics';
import { PendulumSimulation, PeriodMeter } from './simulation';

const earth: PendulumParams = { length: 1, gravity: 9.81, damping: 0, mass: 1 };

function run(simulation: PendulumSimulation, seconds: number, frame = 1 / 60): void {
  for (let elapsed = 0; elapsed < seconds; elapsed += frame) simulation.advance(frame);
}

describe('PeriodMeter', () => {
  it('measures the period of a sampled sine with interpolation', () => {
    const meter = new PeriodMeter();
    const period = 2.5;
    for (let t = 0; t <= 20; t += 0.01)
      meter.push(t, Math.sin((2 * Math.PI * (t + 0.123)) / period));
    expect(meter.period).toBeCloseTo(period, 3);
  });

  it('reports nothing before two crossings were seen', () => {
    const meter = new PeriodMeter();
    meter.push(0, 1);
    meter.push(1, -1);
    meter.push(2, 1);
    expect(meter.period).toBeNull();
  });
});

describe('PendulumSimulation', () => {
  it('starts at rest at the given angle with the full potential energy', () => {
    const simulation = new PendulumSimulation(toRadians(60), earth);
    const snapshot = simulation.snapshot();
    expect(snapshot.time).toBe(0);
    expect(snapshot.nonlinear).toEqual({ theta: toRadians(60), omega: 0 });
    expect(snapshot.linear).toEqual({ theta: toRadians(60), omega: 0 });
    expect(snapshot.energies.kinetic).toBe(0);
    expect(snapshot.energies.potential).toBeCloseTo(9.81 * (1 - Math.cos(toRadians(60))), 12);
  });

  it('is independent of the frame rate', () => {
    const slow = new PendulumSimulation(1, earth);
    const fast = new PendulumSimulation(1, earth);
    for (let frame = 0; frame < 150; frame += 1) slow.advance(1 / 30);
    for (let frame = 0; frame < 720; frame += 1) fast.advance(1 / 144);
    expect(slow.snapshot().time).toBeCloseTo(fast.snapshot().time, 6);
    expect(slow.snapshot().nonlinear.theta).toBeCloseTo(fast.snapshot().nonlinear.theta, 6);
  });

  it('keeps the energy constant without damping', () => {
    const simulation = new PendulumSimulation(toRadians(100), earth);
    run(simulation, 120);
    expect(Math.abs(simulation.snapshot().energyDrift)).toBeLessThan(1e-9);
  });

  it('loses energy with damping', () => {
    const simulation = new PendulumSimulation(toRadians(100), { ...earth, damping: 0.4 });
    run(simulation, 20);
    expect(simulation.snapshot().energyDrift).toBeLessThan(-0.5);
  });

  it('measures the exact period of the nonlinear motion and the small-angle period of the linear one', () => {
    const angle = toRadians(90);
    const simulation = new PendulumSimulation(angle, earth);
    run(simulation, 12);
    expect(simulation.snapshot().measuredPeriod).toBeCloseTo(exactPeriod(angle, earth), 3);
    expect(exactPeriod(angle, earth) / smallAnglePeriod(earth)).toBeGreaterThan(1.18);
  });

  it('shows that the small-angle curve drifts away from the nonlinear one at large angles but not at small ones', () => {
    const small = new PendulumSimulation(toRadians(3), earth);
    const large = new PendulumSimulation(toRadians(90), earth);
    run(small, 10);
    run(large, 10);
    const gap = (sim: PendulumSimulation) =>
      Math.max(...sim.samples.map((s) => Math.abs(s.nonlinear - s.linear)));
    expect(gap(small) / toRadians(3)).toBeLessThan(0.01);
    expect(gap(large) / toRadians(90)).toBeGreaterThan(0.5);
  });

  it('records samples at the sample interval and forgets old ones', () => {
    const simulation = new PendulumSimulation(0.5, earth, { retention: 5 });
    run(simulation, 20);
    const first = simulation.samples[0]!;
    const last = simulation.samples[simulation.samples.length - 1]!;
    expect(last.time - first.time).toBeLessThan(5.1);
    expect(simulation.samples.length).toBeLessThan(600);
    expect(simulation.samples.length).toBeGreaterThan(400);
  });

  it('resets to rest at a new angle and clears history and period', () => {
    const simulation = new PendulumSimulation(1, earth);
    run(simulation, 10);
    simulation.reset(0.3);
    const snapshot = simulation.snapshot();
    expect(snapshot.time).toBe(0);
    expect(snapshot.nonlinear).toEqual({ theta: 0.3, omega: 0 });
    expect(snapshot.measuredPeriod).toBeNull();
    expect(simulation.samples).toHaveLength(1);
  });

  it('keeps the state when a parameter changes and re-baselines the reference energy', () => {
    const simulation = new PendulumSimulation(1, earth);
    run(simulation, 3);
    const before = simulation.snapshot().nonlinear;
    simulation.setParams({ length: 2 });
    const after = simulation.snapshot();
    expect(after.nonlinear).toEqual(before);
    expect(after.energyDrift).toBe(0);
    run(simulation, 30);
    expect(Math.abs(simulation.snapshot().energyDrift)).toBeLessThan(1e-9);
  });

  it('ignores negative time and survives a long pause between frames', () => {
    const simulation = new PendulumSimulation(1, earth);
    simulation.advance(-5);
    expect(simulation.snapshot().time).toBe(0);
    simulation.advance(2);
    expect(simulation.snapshot().time).toBeCloseTo(2, 2);
  });
});
