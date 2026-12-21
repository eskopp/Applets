import { fitCanvas, observeSize } from '../../../lib/canvas';
import { drawChart, type ChartColors, type ChartSeries } from '../../../lib/chart';
import { formatNumber } from '../../../lib/format';
import { Controls, type SliderHandle } from '../../../lib/kit';
import { cssColor, onThemeChange } from '../../../lib/theme';
import { discTop, simplePrecessionRate, slowPrecessionRate } from './physics';
import { TopSimulation, type Sample, type TopSetup } from './simulation';
import { drawTop, type TopColors } from './view';

const FIELDS = ['mass', 'radius', 'lever', 'spin', 'angle', 'rate', 'elevation'] as const;
type FieldName = (typeof FIELDS)[number];

const GRAVITY = 9.81;
const MAX_EXTENT = 0.4;
const HOME_AZIMUTH = Math.PI / 6;
const HOME_ELEVATION = 25;
const MAX_FRAME = 0.1;
const TWO_PI = 2 * Math.PI;

const START = { mass: 1, radius: 0.1, lever: 0.1, spin: 30, angle: 60 };
const INITIAL = {
  ...START,
  rate:
    Math.round(
      (slowPrecessionRate(
        discTop(START.mass, START.radius, START.lever, 9.81),
        START.spin * 2 * Math.PI,
        (START.angle * Math.PI) / 180,
      ) ?? 0) * 100,
    ) / 100,
};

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
  const kit = new Controls(query<HTMLElement>(root, '[data-controls]'));
  const [toggleButton] = kit.buttons([
    { label: 'Start', primary: true, onClick: () => (running ? pause() : start()) },
    { label: 'Zurücksetzen', onClick: () => restart('Zurückgesetzt, Simulation pausiert') },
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
  const preset = kit.select({
    id: 'preset',
    label: 'Beispiel',
    options: [
      { value: 'custom', label: 'Eigene Werte' },
      { value: 'steady', label: 'Gleichmäßige Präzession' },
      { value: 'fast', label: 'Schneller Kreisel mit Nutation' },
      { value: 'nutation', label: 'Langsamer Kreisel mit Nutation' },
      { value: 'fall', label: 'Ohne Eigendrehung (fällt)' },
    ],
    value: 'steady',
    onChange: (value) => applyPreset(value),
  });
  addSlider('spin', 'Eigendrehung f', '1/s', 0, 60, 0.5, INITIAL.spin);
  addSlider('angle', 'Anfangsneigung θ₀', '°', 5, 175, 1, INITIAL.angle);
  addSlider('rate', 'Anfangspräzession φ̇₀', 'rad/s', -20, 20, 0.01, INITIAL.rate);
  addSlider('mass', 'Masse m', 'kg', 0.1, 5, 0.1, INITIAL.mass);
  addSlider('radius', 'Scheibenradius R', 'm', 0.03, 0.3, 0.01, INITIAL.radius);
  addSlider('lever', 'Abstand l des Schwerpunkts', 'm', 0.03, 0.5, 0.01, INITIAL.lever);
  addSlider('elevation', 'Blickwinkel', '°', 5, 80, 1, HOME_ELEVATION);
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
  kit.hint(
    'Ziehen dreht die Ansicht, Doppelklick setzt sie zurück. Leertaste: Start und Pause. Taste R: zurücksetzen. Jede Änderung der Werte startet neu.',
  );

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
  let speed = 1;
  let running = false;
  let azimuth = HOME_AZIMUTH;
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
        azimuth,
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

  const writeField = (name: FieldName, value: number) => {
    sliders[name].set(value);
    values[name] = sliders[name].get();
  };

  const applyField = (name: FieldName) => {
    if (name === 'elevation') {
      drawAll();
      return;
    }
    preset.set('custom');
    restart('Neu gestartet, Simulation pausiert');
  };

  const applyPreset = (value: string) => {
    const choice = PRESETS[value];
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
    restart('Beispiel geladen');
    preset.set(value);
    start();
  };

  // Dragging turns the view around the vertical axis and tilts it.
  let drag: { x: number; y: number; elevation: number } | null = null;
  stage.style.touchAction = 'none';
  stage.style.cursor = 'grab';
  stage.addEventListener('pointerdown', (event) => {
    drag = { x: event.clientX, y: event.clientY, elevation: values.elevation };
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove', (event) => {
    if (!drag) return;
    azimuth += (event.clientX - drag.x) * 0.01;
    drag.x = event.clientX;
    writeField('elevation', Math.round(drag.elevation + (event.clientY - drag.y) * 0.4));
    drawAll();
  });
  for (const type of ['pointerup', 'pointercancel'] as const) {
    stage.addEventListener(type, () => (drag = null));
  }
  stage.addEventListener('dblclick', () => {
    azimuth = HOME_AZIMUTH;
    writeField('elevation', HOME_ELEVATION);
    drawAll();
  });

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
