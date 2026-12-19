import { fitCanvas, observeSize } from '../../../lib/canvas';
import { drawChart, type ChartColors, type ChartSeries } from '../../../lib/chart';
import { formatNumber } from '../../../lib/format';
import { cssColor, onThemeChange } from '../../../lib/theme';
import { discTop, simplePrecessionRate, slowPrecessionRate } from './physics';
import { TopSimulation, type Sample, type TopSetup } from './simulation';
import { drawTop, type TopColors } from './view';

const FIELDS = ['mass', 'radius', 'lever', 'spin', 'angle', 'rate', 'elevation'] as const;
type FieldName = (typeof FIELDS)[number];

const GRAVITY = 9.81;
const MAX_EXTENT = 0.4;
const MAX_FRAME = 0.1;
const TWO_PI = 2 * Math.PI;

type Preset = Partial<Record<FieldName, number>> | 'steady';

const PRESETS: Record<string, Preset> = {
  steady: 'steady',
  nutation: { spin: 20, angle: 90, rate: 0 },
  fall: { spin: 0, angle: 90, rate: 0 },
  fast: { spin: 40, angle: 60, rate: 0 },
};

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
const toDegrees = (radians: number) => (radians * 180) / Math.PI;

function query<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Missing element ${selector}`);
  return element;
}

function isTypingTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && /^(INPUT|SELECT|TEXTAREA|BUTTON|A)$/.test(target.tagName);
}

export function mountTop(root: HTMLElement): void {
  const fields = Object.fromEntries(
    FIELDS.map((name) => [
      name,
      {
        range: query<HTMLInputElement>(root, `[data-field="${name}"] input[type="range"]`),
        number: query<HTMLInputElement>(root, `[data-field="${name}"] input[type="number"]`),
      },
    ]),
  ) as Record<FieldName, { range: HTMLInputElement; number: HTMLInputElement }>;
  const values = Object.fromEntries(
    FIELDS.map((name) => [name, Number(fields[name].range.value)]),
  ) as Record<FieldName, number>;

  const toggleButton = query<HTMLButtonElement>(root, '[data-action="toggle"]');
  const resetButton = query<HTMLButtonElement>(root, '[data-action="reset"]');
  const status = query<HTMLElement>(root, '[data-status]');
  const preset = query<HTMLSelectElement>(root, '[data-preset]');
  const speedSelect = query<HTMLSelectElement>(root, '[data-speed]');
  const stage = query<HTMLCanvasElement>(root, '[data-canvas="top"]');
  const angleChart = query<HTMLCanvasElement>(root, '[data-canvas="angle"]');
  const readouts = new Map<string, HTMLElement>();
  root.querySelectorAll<HTMLElement>('[data-readout]').forEach((element) => {
    readouts.set(element.dataset.readout ?? '', element);
  });

  const setupFromValues = (): TopSetup => ({
    top: discTop(values.mass, values.radius, values.lever, GRAVITY),
    omega3: values.spin * TWO_PI,
    theta0: toRadians(values.angle),
    phiDot0: values.rate,
  });

  const simulation = new TopSimulation(setupFromValues());
  let speed = Number(speedSelect.value);
  let running = false;
  let lastFrame = 0;
  let frameHandle = 0;
  let topColors: TopColors;
  let chartColors: ChartColors;
  let thetaColor = '';

  const readColors = () => {
    chartColors = {
      grid: cssColor('--plot-grid'),
      axis: cssColor('--plot-axis'),
      text: cssColor('--muted'),
    };
    topColors = {
      axis: cssColor('--text'),
      disc: cssColor('--plot-a'),
      spoke: cssColor('--plot-b'),
      trace: cssColor('--plot-c'),
      guide: cssColor('--plot-axis'),
      text: cssColor('--text'),
    };
    thetaColor = cssColor('--plot-a');
  };
  readColors();

  const written = new Map<string, string>();
  const setReadout = (name: string, text: string) => {
    const element = readouts.get(name);
    if (!element || written.get(name) === text) return;
    written.set(name, text);
    element.textContent = text;
  };

  const visible = (samples: readonly Sample[], from: number): Sample[] => {
    let start = samples.length;
    while (start > 0 && (samples[start - 1]?.time ?? 0) >= from) start -= 1;
    return samples.slice(Math.max(0, start - 1));
  };

  const drawAll = () => {
    const snapshot = simulation.snapshot();
    drawTop(
      fitCanvas(stage),
      {
        theta: snapshot.state.theta,
        phi: snapshot.state.phi,
        psi: snapshot.state.psi,
        lever: values.lever,
        radius: values.radius,
        maxExtent: MAX_EXTENT,
        elevation: toRadians(values.elevation),
        trace: snapshot.trace,
      },
      topColors,
    );

    const span = 10;
    const xMax = Math.max(snapshot.time, span);
    const xMin = xMax - span;
    const samples = visible(simulation.samples, xMin);
    const series: ChartSeries<Sample>[] = [
      { color: thetaColor, value: (s) => toDegrees(s.theta), width: 2.5 },
    ];
    drawChart(
      fitCanvas(angleChart),
      samples,
      series,
      { xMin, xMax, yMin: 0, yMax: 180, xLabel: 'Zeit t in s', yLabel: 'Neigung θ in °' },
      chartColors,
    );

    setReadout('time', `${formatNumber(snapshot.time, 2)} s`);
    setReadout('theta', `${formatNumber(toDegrees(snapshot.state.theta), 1)}°`);
    setReadout(
      'range',
      `${formatNumber(toDegrees(snapshot.thetaMin), 1)}° bis ${formatNumber(toDegrees(snapshot.thetaMax), 1)}°`,
    );
    setReadout('phidot', `${formatNumber(snapshot.phiDot, 3)} rad/s`);
    setReadout(
      'mean',
      snapshot.time > 0.5 ? `${formatNumber(snapshot.meanPrecession, 3)} rad/s` : '–',
    );
    setReadout('drift', `${formatNumber(snapshot.energyDrift * 100, 6)} %`);
    setReadout('energy', `${formatNumber(snapshot.energy, 3)} J`);
  };

  const updateDerived = () => {
    const { top, omega3, theta0 } = simulation.setup;
    setReadout('i1', `${formatNumber(top.i1 * 1000, 2)}·10⁻³ kg m²`);
    setReadout('i3', `${formatNumber(top.i3 * 1000, 2)}·10⁻³ kg m²`);
    setReadout(
      'simple',
      omega3 > 0 ? `${formatNumber(simplePrecessionRate(top, omega3), 3)} rad/s` : '–',
    );
    const slow = omega3 > 0 ? slowPrecessionRate(top, omega3, theta0) : null;
    setReadout(
      'exact',
      slow === null ? 'keine gleichmäßige Präzession' : `${formatNumber(slow, 3)} rad/s`,
    );
  };

  const setStatus = (text: string) => {
    status.textContent = text;
  };

  const updateToggle = () => {
    toggleButton.textContent = running ? 'Pause' : 'Start';
    toggleButton.setAttribute(
      'aria-label',
      running ? 'Simulation pausieren' : 'Simulation starten',
    );
  };

  const frame = (now: number) => {
    if (!running) return;
    const elapsed = Math.min(MAX_FRAME, (now - lastFrame) / 1000);
    lastFrame = now;
    simulation.advance(elapsed * speed);
    drawAll();
    frameHandle = requestAnimationFrame(frame);
  };

  const start = () => {
    if (running) return;
    running = true;
    lastFrame = performance.now();
    frameHandle = requestAnimationFrame(frame);
    updateToggle();
    setStatus('Simulation läuft');
  };

  const pause = (message = 'Simulation pausiert') => {
    running = false;
    cancelAnimationFrame(frameHandle);
    updateToggle();
    setStatus(message);
    drawAll();
  };

  const restart = (message?: string) => {
    simulation.reset(setupFromValues());
    updateDerived();
    if (running) drawAll();
    else pause(message);
  };

  const writeField = (name: FieldName, value: number, source?: HTMLInputElement) => {
    const { range, number } = fields[name];
    const clamped = Math.min(Number(range.max), Math.max(Number(range.min), value));
    values[name] = clamped;
    if (source !== range) range.value = String(clamped);
    if (source !== number) number.value = String(clamped);
  };

  const applyField = (name: FieldName) => {
    if (name === 'elevation') {
      drawAll();
      return;
    }
    preset.value = 'custom';
    restart('Neu gestartet, Simulation pausiert');
  };

  for (const name of FIELDS) {
    const { range, number } = fields[name];
    range.addEventListener('input', () => {
      writeField(name, Number(range.value), range);
      applyField(name);
    });
    number.addEventListener('input', () => {
      if (number.value === '' || Number.isNaN(Number(number.value))) return;
      writeField(name, Number(number.value), number);
      applyField(name);
    });
    number.addEventListener('change', () => {
      writeField(name, Number(number.value));
      applyField(name);
    });
  }

  preset.addEventListener('change', () => {
    const choice = PRESETS[preset.value];
    if (!choice) return;
    if (choice === 'steady') {
      writeField('spin', 30);
      writeField('angle', 60);
      const { top, omega3, theta0 } = {
        top: discTop(values.mass, values.radius, values.lever, GRAVITY),
        omega3: 30 * TWO_PI,
        theta0: toRadians(60),
      };
      writeField('rate', slowPrecessionRate(top, omega3, theta0) ?? 0);
    } else {
      for (const [name, value] of Object.entries(choice)) writeField(name as FieldName, value);
    }
    const chosen = preset.value;
    restart('Beispiel geladen');
    preset.value = chosen;
    start();
  });
  speedSelect.addEventListener('change', () => {
    speed = Number(speedSelect.value);
  });
  toggleButton.addEventListener('click', () => (running ? pause() : start()));
  resetButton.addEventListener('click', () => restart('Zurückgesetzt, Simulation pausiert'));

  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target)) return;
    if (event.key === ' ') {
      event.preventDefault();
      if (running) pause();
      else start();
    } else if (event.key === 'r' || event.key === 'R') {
      restart('Zurückgesetzt, Simulation pausiert');
    }
  });

  for (const canvas of [stage, angleChart]) observeSize(canvas, drawAll);
  onThemeChange(() => {
    readColors();
    drawAll();
  });

  updateDerived();
  updateToggle();
  drawAll();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    setStatus('Simulation pausiert, die Bewegung startet auf Knopfdruck');
  } else {
    start();
  }
}
