import { createLoop, formatNumber, mountKit, prefersReducedMotion } from '../../../lib/kit';
import { Plot } from '../../../lib/plot';
import {
  PRESETS,
  angularMomentum,
  clone,
  cluster,
  step,
  totalEnergy,
  totalMomentum,
  type Body,
  type Integrator,
  type Preset,
} from './nbody';

const MAX_TRAIL = 1200;
const COLORS = [
  '#2563eb',
  '#dc2626',
  '#16a34a',
  '#9333ea',
  '#d97706',
  '#0891b2',
  '#db2777',
  '#65a30d',
];
const CLUSTER_ID = 'cluster';

function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

export function mountNBody(root: HTMLElement): void {
  const kit = mountKit(root, [
    { id: 'time', label: 'Zeit t' },
    { id: 'energy', label: 'Gesamtenergie E' },
    { id: 'drift', label: 'Energieabweichung (E − E₀)/|E₀|' },
    { id: 'momentum', label: 'Gesamtimpuls' },
    { id: 'angular', label: 'Drehimpuls L' },
    { id: 'distance', label: 'Kleinster Abstand' },
  ]);

  let preset: Preset = PRESETS[2]!;
  let bodies: Body[] = clone(preset.bodies);
  let integrator: Integrator = 'leapfrog';
  let dtScale = 1;
  let speed = 1;
  let clusterSize = 12;
  let trailLength = 400;
  let softening = preset.softening;
  let time = 0;
  let initialEnergy = totalEnergy(bodies, softening);
  let trails: [number, number][][] = [];
  let driftSamples: { t: number; value: number }[] = [];
  let extent = 2;
  let sinceSample = 0;
  let minDistance = Infinity;

  const info = kit.controls.hint(preset.description);

  const reset = () => {
    bodies = preset.id === CLUSTER_ID ? cluster(clusterSize, seeded(11)) : clone(preset.bodies);
    softening = preset.softening;
    time = 0;
    initialEnergy = totalEnergy(bodies, softening);
    trails = bodies.map((b) => [[b.x, b.y]]);
    driftSamples = [{ t: 0, value: 0 }];
    sinceSample = 0;
    minDistance = Infinity;
    extent = Math.max(1.5, ...bodies.map((b) => Math.max(Math.abs(b.x), Math.abs(b.y)) * 1.3));
    info.textContent = preset.description;
    draw();
  };

  const all: Preset[] = [
    ...PRESETS,
    {
      id: CLUSTER_ID,
      label: 'Sternhaufen (Zufall)',
      description:
        'Gleich schwere Körper mit anfänglicher Kreisbewegung. Enge Begegnungen schleudern einzelne Körper hinaus. Die Glättung (Softening) verhindert unendliche Kräfte.',
      bodies: [],
      dt: 0.002,
      speed: 1,
      softening: 0.05,
    },
  ];
  kit.controls.select({
    id: 'preset',
    label: 'Anfangsbedingung',
    options: all.map((p) => ({ value: p.id, label: p.label })),
    value: preset.id,
    onChange: (value) => {
      preset = all.find((p) => p.id === value) ?? preset;
      speed = preset.speed;
      speedSlider.set(speed);
      dtScale = 1;
      dtSlider.set(1);
      reset();
    },
  });
  kit.controls.select({
    id: 'integrator',
    label: 'Integrationsverfahren',
    options: [
      { value: 'leapfrog', label: 'Leapfrog (Verlet), symplektisch' },
      { value: 'rk4', label: 'Runge-Kutta 4. Ordnung' },
      { value: 'euler', label: 'Explizites Euler-Verfahren' },
    ],
    value: integrator,
    onChange: (value) => {
      integrator = value as Integrator;
      reset();
    },
  });
  const dtSlider = kit.controls.slider({
    id: 'dt',
    label: 'Zeitschritt (Faktor)',
    unit: '×',
    min: 0.25,
    max: 8,
    step: 0.25,
    value: dtScale,
    onChange: (value) => {
      dtScale = value;
    },
  });
  const speedSlider = kit.controls.slider({
    id: 'speed',
    label: 'Ablaufgeschwindigkeit',
    unit: '×',
    min: 0.1,
    max: 8,
    step: 0.1,
    value: speed,
    onChange: (value) => {
      speed = value;
    },
  });
  kit.controls.slider({
    id: 'cluster',
    label: 'Körper im Sternhaufen',
    unit: '',
    min: 4,
    max: 40,
    step: 1,
    value: clusterSize,
    onChange: (value) => {
      clusterSize = value;
      if (preset.id === CLUSTER_ID) reset();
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
  kit.controls.buttons([
    { label: 'Pause', primary: true, onClick: () => (loop.running ? pause() : play()) },
    { label: 'Neu starten', onClick: reset },
  ]);
  const buttonRow = root.querySelectorAll<HTMLButtonElement>('[data-controls] .button-row button');
  const toggle = buttonRow[0];
  kit.controls.hint(
    'Das Euler-Verfahren zeigt, warum die Wahl des Integrators wichtig ist: Die Energie läuft weg, Bahnen spiralen nach außen. Leapfrog und RK4 bleiben stabil.',
  );

  const loop = createLoop((seconds) => {
    const dt = preset.dt * dtScale;
    const target = seconds * speed;
    const count = Math.min(4000, Math.max(1, Math.round(target / dt)));
    for (let i = 0; i < count; i += 1) {
      step(bodies, dt, integrator, softening);
      time += dt;
      sinceSample += dt;
      for (let a = 0; a < bodies.length; a += 1) {
        for (let b = a + 1; b < bodies.length; b += 1) {
          minDistance = Math.min(
            minDistance,
            Math.hypot(bodies[a]!.x - bodies[b]!.x, bodies[a]!.y - bodies[b]!.y),
          );
        }
      }
      if (i % 4 === 0) bodies.forEach((body, index) => trails[index]?.push([body.x, body.y]));
    }
    for (const trail of trails)
      if (trail.length > MAX_TRAIL) trail.splice(0, trail.length - MAX_TRAIL);
    if (sinceSample >= 0.02) {
      sinceSample = 0;
      const e = totalEnergy(bodies, softening);
      driftSamples.push({ t: time, value: (e - initialEnergy) / Math.abs(initialEnergy) });
      if (driftSamples.length > 3000) driftSamples.splice(0, driftSamples.length - 3000);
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

  const draw = () => {
    const palette = kit.palette();
    const { ctx, width, height } = kit.surface('sky');
    ctx.clearRect(0, 0, width, height);
    const wanted =
      Math.max(1.2, ...bodies.map((b) => Math.max(Math.abs(b.x), Math.abs(b.y)))) * 1.3;
    extent += (wanted - extent) * (wanted > extent ? 0.2 : 0.02);
    const scale = Math.min(width, height) / (2 * extent);
    const X = (x: number) => width / 2 + x * scale;
    const Y = (y: number) => height / 2 - y * scale;
    ctx.lineWidth = 1.4;
    trails.forEach((trail, index) => {
      const start = Math.max(0, trail.length - Math.floor(trailLength / 4) - 1);
      if (trail.length - start < 2) return;
      ctx.strokeStyle = COLORS[index % COLORS.length]!;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      trail
        .slice(start)
        .forEach(([x, y], i) => (i === 0 ? ctx.moveTo(X(x), Y(y)) : ctx.lineTo(X(x), Y(y))));
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    const heaviest = Math.max(...bodies.map((b) => b.mass));
    bodies.forEach((b, index) => {
      const radius = 3 + 6 * Math.cbrt(b.mass / heaviest);
      ctx.fillStyle = COLORS[index % COLORS.length]!;
      ctx.beginPath();
      ctx.arc(X(b.x), Y(b.y), radius, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = palette.muted;
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Ausschnitt ± ${formatNumber(extent, 1)} Längeneinheiten`, 10, height - 10);

    const samples = driftSamples;
    const limit = Math.max(1e-6, ...samples.map((s) => Math.abs(s.value))) * 1.15;
    const tMax = Math.max(time, 1);
    const plot = new Plot(
      kit.surface('drift'),
      { xMin: 0, xMax: tMax, yMin: -limit, yMax: limit },
      palette,
      {
        x: 'Zeit t',
        y: '(E − E₀) / |E₀|',
        formatX: (v) => formatNumber(v, v < 10 ? 1 : 0),
        formatY: (v) => (Math.abs(v) < 0.01 && v !== 0 ? v.toExponential(0) : formatNumber(v, 3)),
      },
    );
    plot.line(
      samples.map((s) => [s.t, s.value] as const),
      palette.a,
      2,
    );

    const energy = totalEnergy(bodies, softening);
    const [px, py] = totalMomentum(bodies);
    kit.setReadout('time', formatNumber(time, 2));
    kit.setReadout('energy', formatNumber(energy, 4));
    kit.setReadout(
      'drift',
      `${formatNumber(((energy - initialEnergy) / Math.abs(initialEnergy)) * 100, 4)} %`,
    );
    kit.setReadout('momentum', formatNumber(Math.hypot(px, py), 6));
    kit.setReadout('angular', formatNumber(angularMomentum(bodies), 4));
    kit.setReadout('distance', Number.isFinite(minDistance) ? formatNumber(minDistance, 4) : '–');
  };

  speed = preset.speed;
  speedSlider.set(speed);
  kit.render(draw);
  reset();
  if (prefersReducedMotion()) pause();
  else play();
}
