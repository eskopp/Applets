import { formatNumber, mountKit } from '../../../lib/kit';
import { Plot } from '../../../lib/plot';
import {
  BOHR_RADIUS_PM,
  energyEv,
  meanRadius,
  orbitalName,
  radialDensity,
  radialNodes,
  radiusContaining,
  sampleOrbital,
  seededRandom,
  type OrbitalPoint,
} from './orbital';

const POSITIVE = '#2563eb';
const NEGATIVE = '#dc2626';
const MAX_L = 3;

export function mountOrbitals(root: HTMLElement): void {
  const kit = mountKit(root, [
    { id: 'name', label: 'Orbital' },
    { id: 'energy', label: 'Energie' },
    { id: 'nodes', label: 'Knotenflächen' },
    { id: 'mean', label: 'Mittlerer Abstand ⟨r⟩' },
    { id: 'peak', label: 'Wahrscheinlichster Abstand' },
    { id: 'extent', label: 'Radius mit 99 %' },
  ]);

  let n = 2;
  let l = 1;
  let m = 0;
  let count = 6000;
  let showSign = true;
  let autoRotate = true;
  let yaw = 0.7;
  let pitch = 0.35;
  let points: OrbitalPoint[] = [];
  let extent = 10;
  let handle = 0;

  const resample = () => {
    points = sampleOrbital(n, l, m, count, seededRandom(7));
    extent = radiusContaining(n, l, 0.99);
  };

  kit.controls.slider({
    id: 'n',
    label: 'Hauptquantenzahl n',
    unit: '',
    min: 1,
    max: 6,
    step: 1,
    value: n,
    onChange: (value) => {
      n = value;
      l = Math.min(l, n - 1, MAX_L);
      lSlider.set(l);
      m = Math.max(-l, Math.min(l, m));
      mSlider.set(m);
      update();
    },
  });
  const lSlider = kit.controls.slider({
    id: 'l',
    label: 'Nebenquantenzahl l (s, p, d, f)',
    unit: '',
    min: 0,
    max: MAX_L,
    step: 1,
    value: l,
    onChange: (value) => {
      l = Math.min(value, n - 1);
      lSlider.set(l);
      m = Math.max(-l, Math.min(l, m));
      mSlider.set(m);
      update();
    },
  });
  const mSlider = kit.controls.slider({
    id: 'm',
    label: 'Magnetquantenzahl m (reelle Form)',
    unit: '',
    min: -MAX_L,
    max: MAX_L,
    step: 1,
    value: m,
    onChange: (value) => {
      m = Math.max(-l, Math.min(l, value));
      mSlider.set(m);
      update();
    },
  });
  kit.controls.slider({
    id: 'count',
    label: 'Anzahl der Punkte',
    unit: '',
    min: 1000,
    max: 20000,
    step: 500,
    value: count,
    onChange: (value) => {
      count = value;
      update();
    },
  });
  kit.controls.checkbox('Vorzeichen der Wellenfunktion färben', showSign, (value) => {
    showSign = value;
    draw();
  });
  kit.controls.checkbox('Automatisch drehen', autoRotate, (value) => {
    autoRotate = value;
    if (value) loop();
  });
  kit.controls.hint(
    'Mit der Maus oder dem Finger ziehen dreht das Bild. Blau und rot sind die beiden Vorzeichen der Wellenfunktion.',
  );

  const canvas = kit.canvas('orbital');
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (event) => {
    dragging = true;
    lastX = event.clientX;
    lastY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    yaw += (event.clientX - lastX) * 0.01;
    pitch = Math.max(-1.5, Math.min(1.5, pitch + (event.clientY - lastY) * 0.01));
    lastX = event.clientX;
    lastY = event.clientY;
    draw();
  });
  const release = () => {
    dragging = false;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  const draw = () => {
    const palette = kit.palette();
    const surface = kit.surface('orbital');
    const { ctx, width, height } = surface;
    ctx.clearRect(0, 0, width, height);
    const scale = (0.46 * Math.min(width, height)) / extent;
    const cx = width / 2;
    const cy = height / 2;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    const project = (x: number, y: number, z: number) => {
      const x1 = x * cosY - y * sinY;
      const y1 = x * sinY + y * cosY;
      return {
        x: cx + scale * x1,
        y: cy - scale * (z * cosP - y1 * sinP),
        depth: y1 * cosP + z * sinP,
      };
    };

    ctx.lineWidth = 1.5;
    const axisLength = extent * 0.9;
    for (const [label, vector] of [
      ['x', [1, 0, 0]],
      ['y', [0, 1, 0]],
      ['z', [0, 0, 1]],
    ] as const) {
      const end = project(vector[0] * axisLength, vector[1] * axisLength, vector[2] * axisLength);
      const start = project(0, 0, 0);
      ctx.strokeStyle = palette.axis;
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
      ctx.fillStyle = palette.muted;
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, end.x + (end.x - start.x) * 0.06, end.y + (end.y - start.y) * 0.06);
    }

    const size = Math.max(1.6, Math.min(3, width / 260));
    const projected = points.map((point) => ({
      ...project(point.x, point.y, point.z),
      sign: point.sign,
    }));
    projected.sort((a, b) => a.depth - b.depth);
    ctx.globalAlpha = 0.55;
    for (const point of projected) {
      ctx.fillStyle = showSign ? (point.sign > 0 ? POSITIVE : NEGATIVE) : palette.a;
      ctx.fillRect(point.x - size / 2, point.y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;

    const radialSurface = kit.surface('radial');
    const limit = Math.max(4, Math.ceil(extent * 1.1));
    let peak = 0;
    const samples = 400;
    let peakAt = 0;
    for (let i = 0; i <= samples; i += 1) {
      const r = (limit * i) / samples;
      const value = radialDensity(n, l, r);
      if (value > peak) {
        peak = value;
        peakAt = r;
      }
    }
    const plot = new Plot(
      radialSurface,
      { xMin: 0, xMax: limit, yMin: 0, yMax: peak * 1.15 },
      palette,
      {
        x: 'Abstand r in a₀',
        y: 'P(r) = r² R² in 1/a₀',
        formatY: (value) => formatNumber(value, value < 0.1 ? 3 : 2),
      },
    );
    plot.curve((r) => radialDensity(n, l, r), palette.a, 2.5, [], 600);
    const mean = meanRadius(n, l);
    plot.line(
      [
        [mean, 0],
        [mean, peak * 1.15],
      ],
      palette.c,
      1.5,
      [5, 4],
    );
    plot.text('⟨r⟩', mean, peak * 1.07, palette.c);
    kit.setReadout(
      'peak',
      `${formatNumber(peakAt, 2)} a₀ (${formatNumber(peakAt * BOHR_RADIUS_PM, 0)} pm)`,
    );
  };

  const update = () => {
    resample();
    const radialCount = radialNodes(n, l);
    kit.setReadout('name', orbitalName(n, l, m));
    kit.setReadout('energy', `${formatNumber(energyEv(n), 3)} eV`);
    kit.setReadout('nodes', `${radialCount} Kugelflächen, ${l} Ebenen oder Kegel`);
    kit.setReadout(
      'mean',
      `${formatNumber(meanRadius(n, l), 2)} a₀ (${formatNumber(meanRadius(n, l) * BOHR_RADIUS_PM, 0)} pm)`,
    );
    kit.setReadout('extent', `${formatNumber(extent, 1)} a₀`);
    draw();
  };

  const loop = () => {
    cancelAnimationFrame(handle);
    if (!autoRotate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const tick = () => {
      if (!autoRotate) return;
      if (!dragging) {
        yaw += 0.004;
        draw();
      }
      handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
  };

  kit.render(draw);
  update();
  loop();
}
