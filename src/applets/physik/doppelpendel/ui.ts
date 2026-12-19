import { createLoop, formatNumber, mountKit, prefersReducedMotion } from '../../../lib/kit';
import { Plot } from '../../../lib/plot';
import { toRadians } from '../../../lib/math';
import {
  DEFAULT_PARAMS,
  energy,
  lyapunovFit,
  positions,
  separation,
  step,
  type Params,
  type State,
} from './physics';

const DT = 0.002;
const MAX_TRAIL = 600;
const PRESETS = [
  { id: 'chaos', label: 'Chaotisch: 120° und −90°', t1: 120, t2: -90 },
  { id: 'flip', label: 'Überschlag: 170° und 170°', t1: 170, t2: 170 },
  { id: 'small', label: 'Kleine Schwingung (regulär)', t1: 5, t2: 3 },
  { id: 'slow', label: 'Langsame Normalmode (gleichphasig)', t1: 5, t2: 7.07 },
  { id: 'fast', label: 'Schnelle Normalmode (gegenphasig)', t1: 5, t2: -7.07 },
];

export function mountDoublePendulum(root: HTMLElement): void {
  const kit = mountKit(root, [
    { id: 'time', label: 'Zeit t' },
    { id: 'angles', label: 'Winkel θ₁, θ₂' },
    { id: 'energy', label: 'Gesamtenergie' },
    { id: 'drift', label: 'Energieabweichung' },
    { id: 'separation', label: 'Abstand der beiden Kopien' },
    { id: 'lyapunov', label: 'Lyapunov-Exponent (Schätzung)' },
  ]);

  const params: Params = { ...DEFAULT_PARAMS };
  let theta1 = 120;
  let theta2 = -90;
  let perturbation = 1e-6;
  let showCopy = true;
  let trailLength = 300;
  let speed = 1;
  let main: State = [0, 0, 0, 0];
  let copy: State = [0, 0, 0, 0];
  let time = 0;
  let initialEnergy = 0;
  let sinceSample = 0;
  let history: { time: number; distance: number }[] = [];
  let trail: [number, number][] = [];
  let copyTrail: [number, number][] = [];

  const reset = () => {
    main = [toRadians(theta1), 0, toRadians(theta2), 0];
    copy = [main[0] + perturbation, 0, main[2], 0];
    time = 0;
    sinceSample = 0;
    initialEnergy = energy(params, main).total;
    history = [{ time: 0, distance: separation(main, copy) }];
    trail = [];
    copyTrail = [];
    draw();
  };

  const preset = kit.controls.select({
    id: 'preset',
    label: 'Anfangsbedingung',
    options: [
      { value: 'custom', label: 'Eigene Werte' },
      ...PRESETS.map((p) => ({ value: p.id, label: p.label })),
    ],
    value: 'chaos',
    onChange: (value) => {
      const chosen = PRESETS.find((p) => p.id === value);
      if (!chosen) return;
      theta1 = chosen.t1;
      theta2 = chosen.t2;
      s1.set(theta1);
      s2.set(theta2);
      reset();
    },
  });
  const s1 = kit.controls.slider({
    id: 't1',
    label: 'Anfangswinkel θ₁',
    unit: '°',
    min: -180,
    max: 180,
    step: 1,
    value: theta1,
    onChange: (value) => {
      theta1 = value;
      preset.set('custom');
      reset();
    },
  });
  const s2 = kit.controls.slider({
    id: 't2',
    label: 'Anfangswinkel θ₂',
    unit: '°',
    min: -180,
    max: 180,
    step: 1,
    value: theta2,
    onChange: (value) => {
      theta2 = value;
      preset.set('custom');
      reset();
    },
  });
  kit.controls.slider({
    id: 'mass',
    label: 'Massenverhältnis m₂/m₁',
    unit: '',
    min: 0.1,
    max: 5,
    step: 0.1,
    value: 1,
    onChange: (value) => {
      params.m2 = value;
      reset();
    },
  });
  kit.controls.slider({
    id: 'length',
    label: 'Längenverhältnis l₂/l₁',
    unit: '',
    min: 0.3,
    max: 3,
    step: 0.1,
    value: 1,
    onChange: (value) => {
      params.l2 = value;
      reset();
    },
  });
  kit.controls.select({
    id: 'perturbation',
    label: 'Anfangsunterschied der Kopie (Winkel θ₁)',
    options: [
      { value: '1e-3', label: '0,001 rad' },
      { value: '1e-6', label: '10⁻⁶ rad' },
      { value: '1e-9', label: '10⁻⁹ rad' },
    ],
    value: '1e-6',
    onChange: (value) => {
      perturbation = Number(value);
      reset();
    },
  });
  kit.controls.slider({
    id: 'speed',
    label: 'Geschwindigkeit',
    unit: '×',
    min: 0.25,
    max: 3,
    step: 0.25,
    value: speed,
    onChange: (value) => {
      speed = value;
    },
  });
  kit.controls.slider({
    id: 'trail',
    label: 'Länge der Spur',
    unit: '',
    min: 0,
    max: MAX_TRAIL,
    step: 50,
    value: trailLength,
    onChange: (value) => {
      trailLength = value;
      draw();
    },
  });
  kit.controls.checkbox('Zweite Kopie mit winzigem Unterschied zeigen', showCopy, (value) => {
    showCopy = value;
    draw();
  });
  kit.controls.buttons([
    { label: 'Pause', primary: true, onClick: () => (loop.running ? pause() : play()) },
    { label: 'Neu starten', onClick: reset },
  ]);
  const toggle = root.querySelector<HTMLButtonElement>('[data-controls] .button-row button');
  kit.controls.hint(
    'Beide Kopien starten fast gleich. Wenn sie sich trennen, ist die Bewegung chaotisch.',
  );

  const loop = createLoop((seconds) => {
    const count = Math.min(500, Math.max(1, Math.round((seconds * speed) / DT)));
    for (let i = 0; i < count; i += 1) {
      main = step(params, main, DT);
      copy = step(params, copy, DT);
      time += DT;
      sinceSample += DT;
      if (sinceSample >= 0.05) {
        sinceSample = 0;
        history.push({ time, distance: separation(main, copy) });
        const a = positions(params, main);
        trail.push([a.x2, a.y2]);
        const b = positions(params, copy);
        copyTrail.push([b.x2, b.y2]);
        if (trail.length > MAX_TRAIL) {
          trail.shift();
          copyTrail.shift();
        }
      }
    }
    draw();
  });
  const play = () => {
    loop.start();
    if (toggle) toggle.textContent = 'Pause';
  };
  const pause = () => {
    loop.stop();
    if (toggle) toggle.textContent = 'Weiter';
  };

  const drawPendulum = (
    ctx: CanvasRenderingContext2D,
    state: State,
    color: string,
    alpha: number,
    X: (x: number) => number,
    Y: (y: number) => number,
  ) => {
    const { x1, y1, x2, y2 } = positions(params, state);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(X(0), Y(0));
    ctx.lineTo(X(x1), Y(y1));
    ctx.lineTo(X(x2), Y(y2));
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(X(x1), Y(y1), 6 + 2 * Math.cbrt(params.m1), 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(X(x2), Y(y2), 6 + 2 * Math.cbrt(params.m2), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  };

  const draw = () => {
    const palette = kit.palette();
    const { ctx, width, height } = kit.surface('swing');
    ctx.clearRect(0, 0, width, height);
    const reach = params.l1 + params.l2;
    const scale = (0.46 * Math.min(width, height)) / reach;
    const X = (x: number) => width / 2 + x * scale;
    const Y = (y: number) => height / 2 - y * scale;
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(X(0), Y(0), reach * scale, 0, Math.PI * 2);
    ctx.stroke();
    const drawTrail = (points: [number, number][], color: string) => {
      const from = Math.max(0, points.length - Math.floor(trailLength / 2));
      if (points.length - from < 2) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      points
        .slice(from)
        .forEach(([x, y], i) => (i === 0 ? ctx.moveTo(X(x), Y(y)) : ctx.lineTo(X(x), Y(y))));
      ctx.stroke();
      ctx.globalAlpha = 1;
    };
    drawTrail(trail, palette.a);
    if (showCopy) {
      drawTrail(copyTrail, palette.c);
      drawPendulum(ctx, copy, palette.c, 0.55, X, Y);
    }
    drawPendulum(ctx, main, palette.a, 1, X, Y);
    ctx.fillStyle = palette.text;
    ctx.beginPath();
    ctx.arc(X(0), Y(0), 4, 0, Math.PI * 2);
    ctx.fill();

    const window60 = Math.max(10, time);
    const positive = history.filter((s) => s.distance > 0);
    const logs = positive.map((s) => Math.log10(s.distance));
    const low = Math.floor(Math.min(-10, ...logs, Math.log10(Math.max(perturbation, 1e-12))));
    const plot = new Plot(
      kit.surface('divergence'),
      { xMin: 0, xMax: window60, yMin: low, yMax: 1 },
      palette,
      {
        x: 'Zeit t in s',
        y: 'log₁₀ (Abstand der Kopien)',
        formatX: (v) => formatNumber(v, v < 10 ? 1 : 0),
        formatY: (v) => formatNumber(v, 0),
      },
    );
    plot.line(
      positive.map((s) => [s.time, Math.log10(s.distance)] as const),
      palette.c,
      2.2,
    );

    const e = energy(params, main);
    kit.setReadout('time', `${formatNumber(time, 2)} s`);
    kit.setReadout(
      'angles',
      `${formatNumber((main[0] * 180) / Math.PI, 1)}°, ${formatNumber((main[2] * 180) / Math.PI, 1)}°`,
    );
    kit.setReadout('energy', `${formatNumber(e.total, 4)} J`);
    kit.setReadout(
      'drift',
      `${formatNumber(((e.total - initialEnergy) / Math.abs(initialEnergy || 1)) * 100, 6)} %`,
    );
    kit.setReadout('separation', formatNumber(separation(main, copy), 6));
    const lambda = lyapunovFit(history, 1, Math.min(time, 12));
    kit.setReadout(
      'lyapunov',
      lambda === null || time < 4 ? 'wird gemessen …' : `${formatNumber(lambda, 2)} 1/s`,
    );
  };

  kit.render(draw);
  reset();
  if (prefersReducedMotion()) pause();
  else play();
}
