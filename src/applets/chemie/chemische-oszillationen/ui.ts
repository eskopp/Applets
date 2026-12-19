import { createLoop, formatNumber, mountKit, prefersReducedMotion } from '../../../lib/kit';
import { Plot } from '../../../lib/plot';
import {
  bifurcation,
  hopfThreshold,
  stability,
  step,
  steadyState,
  type Params,
  type State,
} from './brusselator';

const DT = 0.01;
const TRAIL = 4000;
const WINDOW = 60;
const B_RANGE: [number, number] = [0.5, 5];

export function mountOscillations(root: HTMLElement): void {
  const kit = mountKit(root, [
    { id: 'time', label: 'Zeit t' },
    { id: 'state', label: 'Konzentrationen x, y' },
    { id: 'steady', label: 'Stationärer Zustand' },
    { id: 'kind', label: 'Art des stationären Zustands' },
    { id: 'threshold', label: 'Schwelle B = 1 + A²' },
    { id: 'period', label: 'Periode nahe der Schwelle' },
  ]);

  const params: Params = { a: 1, b: 3 };
  let start: State = [1.2, 2.5];
  let state: State = start;
  let time = 0;
  let trail: { t: number; x: number; y: number }[] = [];
  let diagram: { a: number; rows: ReturnType<typeof bifurcation> } | null = null;

  const reset = () => {
    state = start;
    time = 0;
    trail = [{ t: 0, x: state[0], y: state[1] }];
    draw();
  };

  kit.controls.slider({
    id: 'a',
    label: 'Konzentration A',
    unit: '',
    min: 0.5,
    max: 2,
    step: 0.05,
    value: params.a,
    onChange: (value) => {
      params.a = value;
      reset();
    },
  });
  kit.controls.slider({
    id: 'b',
    label: 'Konzentration B',
    unit: '',
    min: B_RANGE[0],
    max: B_RANGE[1],
    step: 0.05,
    value: params.b,
    onChange: (value) => {
      params.b = value;
      reset();
    },
  });
  kit.controls.slider({
    id: 'x0',
    label: 'Start x₀',
    unit: '',
    min: 0.1,
    max: 4,
    step: 0.1,
    value: start[0],
    onChange: (value) => {
      start = [value, start[1]];
      reset();
    },
  });
  kit.controls.slider({
    id: 'y0',
    label: 'Start y₀',
    unit: '',
    min: 0.1,
    max: 6,
    step: 0.1,
    value: start[1],
    onChange: (value) => {
      start = [start[0], value];
      reset();
    },
  });
  let speed = 4;
  kit.controls.select({
    id: 'speed',
    label: 'Geschwindigkeit',
    options: [
      { value: '2', label: 'langsam' },
      { value: '4', label: 'normal' },
      { value: '10', label: 'schnell' },
    ],
    value: '4',
    onChange: (value) => {
      speed = Number(value);
    },
  });
  const [toggle] = kit.controls.buttons([
    { label: 'Pause', primary: true, onClick: () => (loop.running ? pause() : play()) },
    { label: 'Neu starten', onClick: reset },
  ]);
  kit.controls.hint(
    'Alle Größen sind dimensionslos. Unterhalb von B = 1 + A² läuft jede Lösung in den stationären Punkt, oberhalb auf einen Grenzzyklus.',
  );

  const loop = createLoop((seconds) => {
    const target = seconds * speed;
    const count = Math.max(1, Math.round(target / DT));
    for (let i = 0; i < count; i += 1) {
      state = step(params, state, DT);
      time += DT;
      if (i % 2 === 0) trail.push({ t: time, x: state[0], y: state[1] });
    }
    if (trail.length > TRAIL) trail.splice(0, trail.length - TRAIL);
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

  const draw = () => {
    const palette = kit.palette();
    const steady = steadyState(params);
    let xMax = Math.max(3, steady[0] * 1.6);
    let yMax = Math.max(4, steady[1] * 1.6);
    for (const point of trail) {
      xMax = Math.max(xMax, point.x * 1.08);
      yMax = Math.max(yMax, point.y * 1.08);
    }

    const phase = new Plot(kit.surface('phase'), { xMin: 0, xMax, yMin: 0, yMax }, palette, {
      x: 'x (Zwischenprodukt X)',
      y: 'y (Zwischenprodukt Y)',
      formatX: (v) => formatNumber(v, 1),
      formatY: (v) => formatNumber(v, 1),
    });
    phase.line(
      trail.map((p) => [p.x, p.y] as const),
      palette.a,
      2,
    );
    phase.dot(steady[0], steady[1], palette.c, 6);
    phase.dot(state[0], state[1], palette.d, 5);
    phase.text('stationär', steady[0] + xMax * 0.02, steady[1] + yMax * 0.04, palette.c);

    const upper = Math.max(...trail.map((p) => Math.max(p.x, p.y)), steady[1] * 1.3, 3);
    const tMax = Math.max(time, WINDOW);
    const series = new Plot(
      kit.surface('series'),
      { xMin: tMax - WINDOW, xMax: tMax, yMin: 0, yMax: upper * 1.08 },
      palette,
      {
        x: 'Zeit t',
        y: 'Konzentration',
        formatX: (v) => formatNumber(v, 0),
        formatY: (v) => formatNumber(v, 1),
      },
    );
    const visible = trail.filter((p) => p.t >= tMax - WINDOW - 1);
    series.line(
      visible.map((p) => [p.t, p.x] as const),
      palette.a,
      2.2,
    );
    series.line(
      visible.map((p) => [p.t, p.y] as const),
      palette.b,
      2.2,
    );
    series.text('x', tMax - WINDOW * 0.03, visible.at(-1)?.x ?? 0, palette.a, 'right');
    series.text(
      'y',
      tMax - WINDOW * 0.03,
      (visible.at(-1)?.y ?? 0) + upper * 0.05,
      palette.b,
      'right',
    );

    if (!diagram || diagram.a !== params.a) {
      diagram = { a: params.a, rows: bifurcation(params.a, B_RANGE[0], B_RANGE[1], 40) };
    }
    const top = Math.max(...diagram.rows.map((row) => row.high), params.a * 2) * 1.1;
    const bif = new Plot(
      kit.surface('bifurcation'),
      { xMin: B_RANGE[0], xMax: B_RANGE[1], yMin: 0, yMax: top },
      palette,
      {
        x: 'Konzentration B',
        y: 'x nach dem Einschwingen',
        formatX: (v) => formatNumber(v, 1),
        formatY: (v) => formatNumber(v, 1),
      },
    );
    bif.line(
      [
        [B_RANGE[0], params.a],
        [B_RANGE[1], params.a],
      ],
      palette.grid,
      1.5,
      [4, 4],
    );
    bif.line(
      diagram.rows.map((row) => [row.b, row.high] as const),
      palette.a,
      2.2,
    );
    bif.line(
      diagram.rows.map((row) => [row.b, row.low] as const),
      palette.a,
      2.2,
    );
    const threshold = hopfThreshold(params.a);
    bif.line(
      [
        [threshold, 0],
        [threshold, top],
      ],
      palette.c,
      1.8,
      [6, 4],
    );
    bif.text('Hopf', threshold + 0.05, top * 0.94, palette.c);
    bif.dot(params.b, params.a, palette.d, 5);

    const info = stability(params);
    kit.setReadout('time', formatNumber(time, 1));
    kit.setReadout('state', `${formatNumber(state[0], 2)}, ${formatNumber(state[1], 2)}`);
    kit.setReadout(
      'steady',
      `x = ${formatNumber(steady[0], 2)}, y = ${formatNumber(steady[1], 2)}`,
    );
    kit.setReadout('kind', info.kind);
    kit.setReadout(
      'threshold',
      `B = ${formatNumber(threshold, 2)} (jetzt ${formatNumber(params.b, 2)})`,
    );
    kit.setReadout('period', `2π/A ≈ ${formatNumber((2 * Math.PI) / params.a, 2)}`);
  };

  kit.render(draw);
  reset();
  if (prefersReducedMotion()) pause();
  else play();
}
