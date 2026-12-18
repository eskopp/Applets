import { fitCanvas, observeSize } from '../../../lib/canvas';
import { drawChart, symmetricRange, type ChartColors, type ChartSeries } from '../../../lib/chart';
import { formatNumber } from '../../../lib/format';
import { cssColor, onThemeChange } from '../../../lib/theme';
import init, {
  Pendulum,
  period_deviation_percent,
  period_ratio,
  sine_error_percent,
} from '../../../wasm/physik-pendel/physik_pendel.js';
import { drawPendulum, type PendulumColors } from './view';

const FIELDS = ['length', 'angle', 'gravity', 'damping', 'mass'] as const;
type FieldName = (typeof FIELDS)[number];

const MAX_LENGTH = 5;
const MAX_FRAME = 0.1;

interface FieldElements {
  range: HTMLInputElement;
  number: HTMLInputElement;
}

function query<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Missing element ${selector}`);
  return element;
}

function isTypingTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && /^(INPUT|SELECT|TEXTAREA|BUTTON|A)$/.test(target.tagName);
}

/** Fills the table of period ratios. The numbers come from the Rust core. */
function fillPeriodTable(root: HTMLElement): void {
  root.querySelectorAll<HTMLElement>('[data-table-row]').forEach((row) => {
    const degrees = Number(row.dataset.tableRow);
    const cells: Record<string, string> = {
      ratio: formatNumber(period_ratio(degrees), 4),
      deviation: `${formatNumber(period_deviation_percent(degrees), 2)} %`,
      sine: `${formatNumber(sine_error_percent(degrees), 2)} %`,
    };
    for (const [name, text] of Object.entries(cells)) {
      const cell = row.querySelector<HTMLElement>(`[data-cell="${name}"]`);
      if (cell) cell.textContent = text;
    }
  });
}

/**
 * Connects the controls, the Rust simulation and the three drawings of the pendulum page.
 * All numbers shown here are calculated in WebAssembly, this file only reads and draws them.
 */
export async function mountPendulum(root: HTMLElement): Promise<void> {
  const status = query<HTMLElement>(root, '[data-status]');
  const controls = query<HTMLElement>(root, '[data-slot="controls"]');
  status.textContent = 'Rechenkern wird geladen …';
  try {
    await init();
  } catch (error) {
    status.textContent =
      'Der Rechenkern (WebAssembly) konnte nicht geladen werden. Bitte einen aktuellen Browser verwenden.';
    controls.querySelectorAll('input, select, button').forEach((element) => {
      (element as HTMLInputElement).disabled = true;
    });
    throw error;
  }
  fillPeriodTable(root);

  const fields = Object.fromEntries(
    FIELDS.map((name) => [
      name,
      {
        range: query<HTMLInputElement>(root, `[data-field="${name}"] input[type="range"]`),
        number: query<HTMLInputElement>(root, `[data-field="${name}"] input[type="number"]`),
      },
    ]),
  ) as Record<FieldName, FieldElements>;
  const values = Object.fromEntries(
    FIELDS.map((name) => [name, Number(fields[name].range.value)]),
  ) as Record<FieldName, number>;

  const toggleButton = query<HTMLButtonElement>(root, '[data-action="toggle"]');
  const resetButton = query<HTMLButtonElement>(root, '[data-action="reset"]');
  const preset = query<HTMLSelectElement>(root, '[data-preset]');
  const speedSelect = query<HTMLSelectElement>(root, '[data-speed]');
  const showLinear = query<HTMLInputElement>(root, '[data-show-linear]');
  const stage = query<HTMLCanvasElement>(root, '[data-canvas="pendulum"]');
  const angleChart = query<HTMLCanvasElement>(root, '[data-canvas="angle"]');
  const energyChart = query<HTMLCanvasElement>(root, '[data-canvas="energy"]');
  const readouts = new Map<string, HTMLElement>();
  root.querySelectorAll<HTMLElement>('[data-readout]').forEach((element) => {
    readouts.set(element.dataset.readout ?? '', element);
  });
  const kineticBar = query<HTMLElement>(root, '[data-bar="kinetic"]');
  const potentialBar = query<HTMLElement>(root, '[data-bar="potential"]');

  const pendulum = new Pendulum(
    values.angle,
    values.length,
    values.gravity,
    values.damping,
    values.mass,
  );
  const stride = Pendulum.sample_stride();
  let speed = Number(speedSelect.value);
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

  const windowLength = () => Math.min(30, Math.max(6, 4 * pendulum.small_angle_period()));

  const drawAll = () => {
    const time = pendulum.time();

    drawPendulum(
      fitCanvas(stage),
      {
        theta: pendulum.theta_radians(),
        thetaDegrees: pendulum.theta_degrees(),
        linearTheta: pendulum.linear_theta_radians(),
        showLinear: showLinear.checked,
        length: values.length,
        maxLength: MAX_LENGTH,
        mass: values.mass,
      },
      pendulumColors,
    );

    const span = windowLength();
    const xMax = Math.max(time, span);
    const xMin = xMax - span;
    const flat = pendulum.samples_since(xMin);
    const count = flat.length / stride;
    const data = { count, x: (index: number) => flat[index * stride] ?? 0 };
    const column = (offset: number) => (index: number) => flat[index * stride + offset] ?? 0;

    let largestAngle = values.angle;
    let largestEnergy = pendulum.reference_energy();
    for (let index = 0; index < count; index += 1) {
      largestAngle = Math.max(largestAngle, Math.abs(column(1)(index)), Math.abs(column(2)(index)));
      largestEnergy = Math.max(largestEnergy, column(5)(index));
    }

    const [angleMin, angleMax] = symmetricRange(largestAngle, 5);
    const angleSeries: ChartSeries[] = [
      { color: seriesColors.nonlinear, y: column(1), width: 2.5 },
    ];
    if (showLinear.checked) {
      angleSeries.push({ color: seriesColors.linear, y: column(2), width: 2, dash: [7, 5] });
    }
    drawChart(
      fitCanvas(angleChart),
      data,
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
      data,
      [
        { color: seriesColors.total, y: column(5), width: 2, dash: [2, 4] },
        { color: seriesColors.kinetic, y: column(3) },
        { color: seriesColors.potential, y: column(4) },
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

    const kinetic = pendulum.kinetic_energy();
    const potential = pendulum.potential_energy();
    const scale = Math.max(pendulum.reference_energy(), pendulum.total_energy(), 1e-12);
    kineticBar.style.width = `${(100 * kinetic) / scale}%`;
    potentialBar.style.width = `${(100 * potential) / scale}%`;

    setReadout('time', `${formatNumber(time, 2)} s`);
    setReadout('theta', `${formatNumber(pendulum.theta_degrees(), 1)}°`);
    setReadout('omega', `${formatNumber(pendulum.omega(), 2)} rad/s`);
    setReadout('kinetic', `${formatNumber(kinetic, 3)} J`);
    setReadout('potential', `${formatNumber(potential, 3)} J`);
    setReadout('total', `${formatNumber(pendulum.total_energy(), 3)} J`);
    setReadout(
      'drift',
      `${formatNumber(pendulum.energy_drift_percent(), values.damping === 0 ? 6 : 2)} %`,
    );
    const measured = pendulum.measured_period();
    setReadout('measured', measured === undefined ? '–' : `${formatNumber(measured, 3)} s`);
  };

  const updateDerived = () => {
    setReadout('t0', `${formatNumber(pendulum.small_angle_period(), 3)} s`);
    setReadout('texact', `${formatNumber(pendulum.exact_period(), 3)} s`);
    setReadout('deviation', `${formatNumber(pendulum.period_deviation_percent(), 2)} %`);
    setReadout('omega0', `${formatNumber(pendulum.natural_frequency(), 3)} rad/s`);
    const damped = pendulum.damped_period();
    setReadout(
      'regime',
      values.damping === 0
        ? 'ungedämpft'
        : damped === undefined
          ? 'aperiodisch (γ ≥ 2ω₀)'
          : `schwach gedämpft, T_d = ${formatNumber(damped, 3)} s`,
    );
    query<HTMLElement>(root, '[data-critical]').textContent =
      `${formatNumber(pendulum.critical_damping(), 2)} s⁻¹`;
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
    pendulum.advance(elapsed * speed);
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
    pendulum.reset(values.angle);
    updateDerived();
    pause('Zurückgesetzt, Simulation pausiert');
  };

  const writeField = (name: FieldName, value: number, source?: HTMLInputElement) => {
    const { range, number } = fields[name];
    const clamped = Math.min(Number(range.max), Math.max(Number(range.min), value));
    values[name] = clamped;
    if (source !== range) range.value = String(clamped);
    if (source !== number) number.value = String(clamped);
  };

  const applyField = (name: FieldName) => {
    switch (name) {
      case 'angle':
        pendulum.reset(values.angle);
        break;
      case 'length':
        pendulum.set_length(values.length);
        break;
      case 'gravity':
        pendulum.set_gravity(values.gravity);
        break;
      case 'damping':
        pendulum.set_damping(values.damping);
        break;
      case 'mass':
        pendulum.set_mass(values.mass);
        break;
    }
    if (name === 'gravity') {
      const match = Array.from(preset.options).find(
        (option) =>
          option.value !== 'custom' && Math.abs(Number(option.value) - values.gravity) < 1e-9,
      );
      preset.value = match ? match.value : 'custom';
    }
    updateDerived();
    drawAll();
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
    if (preset.value === 'custom') return;
    writeField('gravity', Number(preset.value));
    applyField('gravity');
  });
  speedSelect.addEventListener('change', () => {
    speed = Number(speedSelect.value);
  });
  showLinear.addEventListener('change', drawAll);
  toggleButton.addEventListener('click', () => (running ? pause() : start()));
  resetButton.addEventListener('click', reset);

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
