import {
  DEFAULT_PARAMS,
  energies,
  rk4Step,
  type Energies,
  type PendulumParams,
  type PendulumState,
} from './physics';

export interface Sample {
  time: number;
  /** Angle of the full (nonlinear) pendulum in rad. */
  nonlinear: number;
  /** Angle of the small-angle approximation in rad. */
  linear: number;
  energies: Energies;
}

export interface Snapshot {
  time: number;
  nonlinear: PendulumState;
  linear: PendulumState;
  energies: Energies;
  /** Total energy at the start of the run or at the last parameter change in J. */
  referenceEnergy: number;
  /** Relative deviation of the total energy from `referenceEnergy`. */
  energyDrift: number;
  /** Period measured from successive upward zero crossings in s, null until two were seen. */
  measuredPeriod: number | null;
}

export interface SimulationOptions {
  /** Fixed integration step in s. */
  step?: number;
  /** Time between recorded samples in s. */
  sampleInterval?: number;
  /** How long samples are kept in s. */
  retention?: number;
}

/** Detects upward zero crossings of a signal and reports the time between the last two. */
export class PeriodMeter {
  private previous: { time: number; value: number } | null = null;
  private lastCrossing: number | null = null;
  period: number | null = null;

  push(time: number, value: number): void {
    const before = this.previous;
    if (before && before.value < 0 && value >= 0) {
      const fraction = -before.value / (value - before.value);
      const crossing = before.time + fraction * (time - before.time);
      if (this.lastCrossing !== null) this.period = crossing - this.lastCrossing;
      this.lastCrossing = crossing;
    }
    this.previous = { time, value };
  }
}

/**
 * Time stepping of the pendulum and of its small-angle approximation side by side. The class holds
 * state only, it never touches the DOM and does not know about animation frames: the caller says how
 * much time has passed.
 */
export class PendulumSimulation {
  params: PendulumParams;
  readonly samples: Sample[] = [];

  private readonly step: number;
  private readonly sampleInterval: number;
  private readonly retention: number;
  private initialAngle: number;
  private nonlinear: PendulumState;
  private linear: PendulumState;
  private time = 0;
  private pending = 0;
  private sinceSample = 0;
  private referenceEnergy = 0;
  private meter = new PeriodMeter();

  constructor(
    initialAngle: number,
    params: PendulumParams = DEFAULT_PARAMS,
    options: SimulationOptions = {},
  ) {
    this.params = { ...params };
    this.step = options.step ?? 1 / 1000;
    this.sampleInterval = options.sampleInterval ?? 1 / 100;
    this.retention = options.retention ?? 40;
    this.initialAngle = initialAngle;
    this.nonlinear = { theta: initialAngle, omega: 0 };
    this.linear = { theta: initialAngle, omega: 0 };
    this.restart();
  }

  /** Starts again at `initialAngle` (default: the angle of the last start) at rest. */
  reset(initialAngle = this.initialAngle): void {
    this.initialAngle = initialAngle;
    this.nonlinear = { theta: initialAngle, omega: 0 };
    this.linear = { theta: initialAngle, omega: 0 };
    this.restart();
  }

  /**
   * Changes length, gravity, damping or mass while running. The state is kept. The reference energy
   * for the drift is set to the current energy, because changing a parameter is work done from outside.
   */
  setParams(change: Partial<PendulumParams>): void {
    this.params = { ...this.params, ...change };
    this.referenceEnergy = energies(this.nonlinear, this.params).total;
  }

  /** Advances the simulation by `seconds` of simulated time, in fixed integration steps. */
  advance(seconds: number): void {
    this.pending += Math.max(0, seconds);
    while (this.pending >= this.step) {
      this.nonlinear = rk4Step(this.nonlinear, this.params, this.step);
      this.linear = rk4Step(this.linear, this.params, this.step, true);
      this.pending -= this.step;
      this.time += this.step;
      this.meter.push(this.time, this.nonlinear.theta);
      this.sinceSample += this.step;
      if (this.sinceSample >= this.sampleInterval) {
        this.sinceSample -= this.sampleInterval;
        this.record();
      }
    }
  }

  snapshot(): Snapshot {
    const current = energies(this.nonlinear, this.params);
    return {
      time: this.time,
      nonlinear: { ...this.nonlinear },
      linear: { ...this.linear },
      energies: current,
      referenceEnergy: this.referenceEnergy,
      energyDrift:
        this.referenceEnergy > 0
          ? (current.total - this.referenceEnergy) / this.referenceEnergy
          : 0,
      measuredPeriod: this.meter.period,
    };
  }

  private restart(): void {
    this.time = 0;
    this.pending = 0;
    this.sinceSample = 0;
    this.samples.length = 0;
    this.meter = new PeriodMeter();
    this.referenceEnergy = energies(this.nonlinear, this.params).total;
    this.meter.push(0, this.nonlinear.theta);
    this.record();
  }

  private record(): void {
    this.samples.push({
      time: this.time,
      nonlinear: this.nonlinear.theta,
      linear: this.linear.theta,
      energies: energies(this.nonlinear, this.params),
    });
    const oldest = this.time - this.retention;
    let drop = 0;
    while (drop < this.samples.length - 1 && (this.samples[drop]?.time ?? Infinity) < oldest)
      drop += 1;
    if (drop > 0) this.samples.splice(0, drop);
  }
}
