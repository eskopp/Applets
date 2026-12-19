import { axisDirection, energy, momenta, step, type Top, type TopState } from './physics';

export interface TopSetup {
  top: Top;
  /** Eigendrehung um die Figurenachse in rad/s. */
  omega3: number;
  /** Startwinkel der Figurenachse zur Senkrechten in rad. */
  theta0: number;
  /** Start-Präzessionsgeschwindigkeit in rad/s. */
  phiDot0: number;
}

export interface Sample {
  time: number;
  theta: number;
  energy: number;
}

export interface Snapshot {
  time: number;
  state: TopState;
  phiDot: number;
  energy: number;
  /** Relative Abweichung der Energie vom Startwert. */
  energyDrift: number;
  thetaMin: number;
  thetaMax: number;
  /** Mittlere Präzessionsgeschwindigkeit seit dem Start in rad/s. */
  meanPrecession: number;
  /** Spitze der Figurenachse in Einheitslängen, für die Spur. */
  trace: readonly [number, number, number][];
}

const STEP = 1 / 1000;
const SAMPLE_INTERVAL = 1 / 100;
const RETENTION = 30;
const TRACE_LENGTH = 1500;
const TRACE_INTERVAL = 1 / 120;

/** Zeitschritte des Kreisels. Hält nur Zustand, kennt weder DOM noch Animationsbilder. */
export class TopSimulation {
  readonly samples: Sample[] = [];
  setup: TopSetup;

  private state: TopState;
  private phiDot: number;
  private pPhi = 0;
  private pPsi = 0;
  private time = 0;
  private pending = 0;
  private sinceSample = 0;
  private sinceTrace = 0;
  private referenceEnergy = 0;
  private thetaMin = 0;
  private thetaMax = 0;
  private trace: [number, number, number][] = [];

  constructor(setup: TopSetup) {
    this.setup = setup;
    this.state = { theta: setup.theta0, thetaDot: 0, phi: 0, psi: 0 };
    this.phiDot = setup.phiDot0;
    this.restart();
  }

  reset(setup: TopSetup = this.setup): void {
    this.setup = setup;
    this.state = { theta: setup.theta0, thetaDot: 0, phi: 0, psi: 0 };
    this.phiDot = setup.phiDot0;
    this.restart();
  }

  advance(seconds: number): void {
    const { top, omega3 } = this.setup;
    this.pending += Math.max(0, seconds);
    while (this.pending >= STEP) {
      const next = step(top, omega3, this.pPhi, this.pPsi, this.state, STEP);
      this.state = next;
      this.phiDot = next.phiDot;
      this.pending -= STEP;
      this.time += STEP;
      this.thetaMin = Math.min(this.thetaMin, next.theta);
      this.thetaMax = Math.max(this.thetaMax, next.theta);
      this.sinceSample += STEP;
      this.sinceTrace += STEP;
      if (this.sinceTrace >= TRACE_INTERVAL) {
        this.sinceTrace -= TRACE_INTERVAL;
        this.trace.push(axisDirection(next.theta, next.phi));
        if (this.trace.length > TRACE_LENGTH) this.trace.shift();
      }
      if (this.sinceSample >= SAMPLE_INTERVAL) {
        this.sinceSample -= SAMPLE_INTERVAL;
        this.record();
      }
    }
  }

  snapshot(): Snapshot {
    const current = this.currentEnergy();
    return {
      time: this.time,
      state: { ...this.state },
      phiDot: this.phiDot,
      energy: current,
      energyDrift:
        this.referenceEnergy !== 0
          ? (current - this.referenceEnergy) / Math.abs(this.referenceEnergy)
          : 0,
      thetaMin: this.thetaMin,
      thetaMax: this.thetaMax,
      meanPrecession: this.time > 0 ? this.state.phi / this.time : this.setup.phiDot0,
      trace: this.trace,
    };
  }

  private currentEnergy(): number {
    return energy(
      this.setup.top,
      this.setup.omega3,
      this.state.theta,
      this.state.thetaDot,
      this.phiDot,
    );
  }

  private restart(): void {
    const { top, omega3, theta0, phiDot0 } = this.setup;
    const { pPhi, pPsi } = momenta(top, omega3, theta0, phiDot0);
    this.pPhi = pPhi;
    this.pPsi = pPsi;
    this.time = 0;
    this.pending = 0;
    this.sinceSample = 0;
    this.sinceTrace = 0;
    this.samples.length = 0;
    this.thetaMin = theta0;
    this.thetaMax = theta0;
    this.trace = [axisDirection(theta0, 0)];
    this.referenceEnergy = this.currentEnergy();
    this.record();
  }

  private record(): void {
    this.samples.push({ time: this.time, theta: this.state.theta, energy: this.currentEnergy() });
    const oldest = this.time - RETENTION;
    let drop = 0;
    while (drop < this.samples.length - 1 && (this.samples[drop]?.time ?? Infinity) < oldest)
      drop += 1;
    if (drop > 0) this.samples.splice(0, drop);
  }
}
