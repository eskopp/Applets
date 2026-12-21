import { fitCanvas, observeSize } from '../../../lib/canvas';
import { drawChart, symmetricRange, type ChartColors, type ChartSeries } from '../../../lib/chart';
import { formatNumber } from '../../../lib/format';
import { Controls, type SliderHandle } from '../../../lib/kit';
import { cssColor, onThemeChange } from '../../../lib/theme';
import {
  criticalDamping,
  dampedPeriod,
  exactPeriod,
  naturalFrequency,
  smallAnglePeriod,
  toDegrees,
  toRadians,
  type PendulumParams,
} from './physics';
import { PendulumSimulation, type Sample } from './simulation';
import { drawPendulum, type PendulumColors } from './view';

const FIELDS = ['length', 'angle', 'gravity', 'damping', 'mass'] as const;
type FieldName = (typeof FIELDS)[number];

const MAX_LENGTH = 5;
const GRAVITY_PRESETS = [9.81, 1.62, 3.71, 24.79];
const MAX_FRAME = 0.1;

function query<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Missing element ${selector}`);
  return element;
}

function isTypingTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && /^(INPUT|SELECT|TEXTAREA|BUTTON|A)$/.test(target.tagName);
}

/** Connects the controls, the simulation and the three drawings of the pendulum page. */
export function mountPendulum(root: HTMLElement): void {
  const kit = new Controls(query<HTMLElement>(root, '[data-controls]'));
  const [toggleButton] = kit.buttons([
    { label: 'Start', primary: true, onClick: () => (running ? pause() : start()) },
    { label: 'Zurücksetzen', onClick: () => reset() },
  ]) as [HTMLButtonElement];
  const status = kit.hint('Bereit');
  status.setAttribute('role', 'status');

  const values = {} as Record<FieldName, number>;
  const sliders = {} as Record<FieldName, SliderHandle>;
  const addSlider = (
    name: FieldName,
    label: string,
    unit: string,
    min: number,
    max: number,
    step: number,
    value: number,
  ) => {
    values[name] = value;
    sliders[name] = kit.slider({
      id: name,
      label,
      unit,
      min,
      max,
      step,
      value,
      onChange: (next) => {
        values[name] = next;
        applyField(name);
      },
    });
  };
  addSlider('length', 'Pendellänge L', 'm', 0.2, 5, 0.05, 1);
  addSlider('angle', 'Anfangswinkel θ₀', '°', 1, 175, 1, 45);
  addSlider('gravity', 'Erdbeschleunigung g', 'm/s²', 1, 30, 0.01, 9.81);
  const preset = kit.select({
    id: 'preset',
    label: 'Himmelskörper',
    options: [
      { value: '9.81', label: 'Erde (9,81)' },
      { value: '1.62', label: 'Mond (1,62)' },
      { value: '3.71', label: 'Mars (3,71)' },
      { value: '24.79', label: 'Jupiter (24,79)' },
      { value: 'custom', label: 'Eigener Wert' },
    ],
    value: '9.81',
    onChange: (value) => applyPreset(value),
  });
  addSlider('damping', 'Dämpfung γ', '1/s', 0, 8, 0.01, 0);
  addSlider('mass', 'Masse m', 'kg', 0.1, 10, 0.1, 1);
  const showLinear = kit.checkbox('Kleinwinkelnäherung zeigen', true, () => drawAll());
  kit.select({
    id: 'speed',
    label: 'Geschwindigkeit',
    options: [
      { value: '0.25', label: 'Zeitlupe ×0,25' },
      { value: '0.5', label: '×0,5' },
      { value: '1', label: 'Echtzeit ×1' },
      { value: '2', label: '×2' },
    ],
    value: '1',
    onChange: (value) => {
      speed = Number(value);
    },
  });
  kit.hint('Leertaste: Start und Pause. Taste R: zurücksetzen.');

  const stage = query<HTMLCanvasElement>(root, '[data-canvas="pendulum"]');
  const angleChart = query<HTMLCanvasElement>(root, '[data-canvas="angle"]');
  const energyChart = query<HTMLCanvasElement>(root, '[data-canvas="energy"]');
  const readouts = new Map<string, HTMLElement>();
  root.querySelectorAll<HTMLElement>('[data-readout]').forEach((element) => {
    readouts.set(element.dataset.readout ?? '', element);
  });
  const kineticBar = query<HTMLElement>(root, '[data-bar="kinetic"]');
  const potentialBar = query<HTMLElement>(root, '[data-bar="potential"]');

  const paramsFromValues = (): PendulumParams => ({
    length: values.length,
    gravity: values.gravity,
    damping: values.damping,
    mass: values.mass,
  });

  const simulation = new PendulumSimulation(toRadians(values.angle), paramsFromValues());
  let speed = 1;
  let running = false;
  let lastFrame = 0;
  let frameHandle = 0;
  let pendulumColors: PendulumColors;
  let chartColors: ChartColors;
  let seriesColors: {
    nonlinear: string;
    linear: string;
    kinetic: string;
    potential: string;
    total: string;
  };

  const readColors = () => {
    chartColors = {
      grid: cssColor('--plot-grid'),
      axis: cssColor('--plot-axis'),
      text: cssColor('--muted'),
    };
    pendulumColors = {
      rod: cssColor('--text'),
      bob: cssColor('--plot-a'),
      ghost: cssColor('--plot-b'),
      guide: cssColor('--plot-axis'),
      text: cssColor('--text'),
      accent: cssColor('--plot-c'),
    };
    seriesColors = {
      nonlinear: cssColor('--plot-a'),
      linear: cssColor('--plot-b'),
      kinetic: cssColor('--plot-d'),
      potential: cssColor('--plot-c'),
      total: cssColor('--text'),
    };
  };
  readColors();

  const written = new Map<string, string>();
  const setReadout = (name: string, text: string) => {
    const element = readouts.get(name);
    if (!element || written.get(name) === text) return;
    written.set(name, text);
    element.textContent = text;
  };

  const windowLength = () => Math.min(30, Math.max(6, 4 * smallAnglePeriod(simulation.params)));

  const visible = (samples: readonly Sample[], from: number): Sample[] => {
    let start = samples.length;
    while (start > 0 && (samples[start - 1]?.time ?? 0) >= from) start -= 1;
    return samples.slice(Math.max(0, start - 1));
  };

  const drawAll = () => {
    const snapshot = simulation.snapshot();
    const params = simulation.params;

    drawPendulum(
      fitCanvas(stage),
      {
        theta: snapshot.nonlinear.theta,
        linearTheta: snapshot.linear.theta,
        showLinear: showLinear.get(),
        length: params.length,
        maxLength: MAX_LENGTH,
        mass: params.mass,
      },
      pendulumColors,
    );

    const span = windowLength();
    const xMax = Math.max(snapshot.time, span);
    const xMin = xMax - span;
    const samples = visible(simulation.samples, xMin);

    let largestAngle = toRadians(values.angle);
    let largestEnergy = snapshot.referenceEnergy;
    for (const sample of samples) {
      largestAngle = Math.max(largestAngle, Math.abs(sample.nonlinear), Math.abs(sample.linear));
      largestEnergy = Math.max(largestEnergy, sample.energies.total);
    }
    const [angleMin, angleMax] = symmetricRange(toDegrees(largestAngle), 5);
    const angleSeries: ChartSeries<Sample>[] = [
      { color: seriesColors.nonlinear, value: (s) => toDegrees(s.nonlinear), width: 2.5 },
    ];
    if (showLinear.get()) {
      angleSeries.push({
        color: seriesColors.linear,
        value: (s) => toDegrees(s.linear),
        width: 2,
        dash: [7, 5],
      });
    }
    drawChart(
      fitCanvas(angleChart),
      samples,
      angleSeries,
      {
        xMin,
        xMax,
        yMin: angleMin,
        yMax: angleMax,
        xLabel: 'Zeit t in s',
        yLabel: 'Winkel θ in °',
      },
      chartColors,
    );

    drawChart(
      fitCanvas(energyChart),
      samples,
      [
        { color: seriesColors.total, value: (s) => s.energies.total, width: 2, dash: [2, 4] },
        { color: seriesColors.kinetic, value: (s) => s.energies.kinetic },
        { color: seriesColors.potential, value: (s) => s.energies.potential },
      ],
      {
        xMin,
        xMax,
        yMin: 0,
        yMax: Math.max(largestEnergy * 1.1, 1e-6),
        xLabel: 'Zeit t in s',
        yLabel: 'Energie in J',
        formatY: (value) => formatNumber(value, value < 1 ? 2 : 1),
      },
      chartColors,
    );

    const energy = snapshot.energies;
    const scale = Math.max(snapshot.referenceEnergy, energy.total, 1e-12);
    kineticBar.style.width = `${(100 * energy.kinetic) / scale}%`;
    potentialBar.style.width = `${(100 * energy.potential) / scale}%`;

    setReadout('time', `${formatNumber(snapshot.time, 2)} s`);
    setReadout('theta', `${formatNumber(toDegrees(snapshot.nonlinear.theta), 1)}°`);
    setReadout('omega', `${formatNumber(snapshot.nonlinear.omega, 2)} rad/s`);
    setReadout('kinetic', `${formatNumber(energy.kinetic, 3)} J`);
    setReadout('potential', `${formatNumber(energy.potential, 3)} J`);
    setReadout('total', `${formatNumber(energy.total, 3)} J`);
    setReadout(
      'drift',
      `${formatNumber(snapshot.energyDrift * 100, params.damping === 0 ? 6 : 2)} %`,
    );
    setReadout(
      'measured',
      snapshot.measuredPeriod === null ? '–' : `${formatNumber(snapshot.measuredPeriod, 3)} s`,
    );
  };

  const updateDerived = () => {
    const params = simulation.params;
    const theta0 = toRadians(values.angle);
    const small = smallAnglePeriod(params);
    const exact = exactPeriod(theta0, params);
    setReadout('t0', `${formatNumber(small, 3)} s`);
    setReadout('texact', `${formatNumber(exact, 3)} s`);
    setReadout('deviation', `${formatNumber((exact / small - 1) * 100, 2)} %`);
    setReadout('omega0', `${formatNumber(naturalFrequency(params), 3)} rad/s`);
    const damped = dampedPeriod(params);
    setReadout(
      'regime',
      params.damping === 0
        ? 'ungedämpft'
        : damped === null
          ? 'aperiodisch (γ ≥ 2ω₀)'
          : `schwach gedämpft, T_d = ${formatNumber(damped, 3)} s`,
    );
    const limit = formatNumber(criticalDamping(params), 2);
    query<HTMLElement>(root, '[data-critical]').textContent = `${limit} s⁻¹`;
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

  const reset = () => {
    simulation.reset(toRadians(values.angle));
    updateDerived();
    pause('Zurückgesetzt, Simulation pausiert');
  };

  const writeField = (name: FieldName, value: number) => {
    sliders[name].set(value);
    values[name] = sliders[name].get();
  };

  const applyField = (name: FieldName) => {
    if (name === 'angle') {
      simulation.reset(toRadians(values.angle));
    } else {
      simulation.setParams({ [name]: values[name] });
    }
    if (name === 'gravity') {
      const match = GRAVITY_PRESETS.find((option) => Math.abs(option - values.gravity) < 1e-9);
      preset.set(match === undefined ? 'custom' : String(match));
    }
    updateDerived();
    drawAll();
  };

  const applyPreset = (value: string) => {
    if (value === 'custom') return;
    writeField('gravity', Number(value));
    applyField('gravity');
  };

  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target)) return;
    if (event.key === ' ') {
      event.preventDefault();
      if (running) pause();
      else start();
    } else if (event.key === 'r' || event.key === 'R') {
      reset();
    }
  });

  for (const canvas of [stage, angleChart, energyChart]) observeSize(canvas, drawAll);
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
