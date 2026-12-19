import { createLoop, formatNumber, mountKit, prefersReducedMotion } from '../../../lib/kit';
import { Plot } from '../../../lib/plot';
import {
  angularMomentumMagnitude,
  angularMomentumSpace,
  cuboidInertia,
  instabilityRate,
  intermediateAxis,
  rotationMatrix,
  rotationalEnergy,
  step,
  type Inertia,
  type State,
} from './euler';

const DT = 0.002;
const WINDOW = 20;
const AXIS_COLORS = ['#2563eb', '#dc2626', '#16a34a'];

const SHAPES = [
  { id: 'racket', label: 'Quader 1 : 2 : 3 (Tennisschläger)', a: 3, b: 2, c: 1 },
  { id: 'book', label: 'Flaches Buch 3 : 2 : 0,4', a: 3, b: 2, c: 0.4 },
  { id: 'rod', label: 'Langer Stab 3 : 0,6 : 0,6', a: 3, b: 0.6, c: 0.6 },
];

function polhodes(inertia: Inertia): [number, number, number][][] {
  // Seeds auf der Einheitssphäre für den Drehimpuls, integriert mit den Eulerschen Gleichungen für L.
  const curves: [number, number, number][][] = [];
  const seeds = 36;
  for (let i = 0; i < seeds; i += 1) {
    const z = 1 - (2 * (i + 0.5)) / seeds;
    const radius = Math.sqrt(1 - z * z);
    const angle = i * 2.399963;
    let l: [number, number, number] = [radius * Math.cos(angle), radius * Math.sin(angle), z];
    const curve: [number, number, number][] = [l];
    const dt = 0.03;
    const f = (v: readonly number[]) => {
      const w1 = v[0]! / inertia.i1;
      const w2 = v[1]! / inertia.i2;
      const w3 = v[2]! / inertia.i3;
      return [
        l2dot(v[1]!, w3, v[2]!, w2),
        l2dot(v[2]!, w1, v[0]!, w3),
        l2dot(v[0]!, w2, v[1]!, w1),
      ];
    };
    function l2dot(a: number, wa: number, b: number, wb: number): number {
      return a * wa - b * wb;
    }
    for (let k = 0; k < 900; k += 1) {
      const k1 = f(l);
      const k2 = f(l.map((v, j) => v + 0.5 * dt * k1[j]!));
      const k3 = f(l.map((v, j) => v + 0.5 * dt * k2[j]!));
      const k4 = f(l.map((v, j) => v + dt * k3[j]!));
      l = l.map((v, j) => v + (dt / 6) * (k1[j]! + 2 * k2[j]! + 2 * k3[j]! + k4[j]!)) as [
        number,
        number,
        number,
      ];
      const norm = Math.hypot(...l);
      l = [l[0] / norm, l[1] / norm, l[2] / norm];
      curve.push(l);
    }
    curves.push(curve);
  }
  return curves;
}

export function mountFreeTop(root: HTMLElement): void {
  const kit = mountKit(root, [
    { id: 'inertia', label: 'Hauptträgheitsmomente I₁, I₂, I₃' },
    { id: 'axis', label: 'Gedrehte Achse' },
    { id: 'rate', label: 'Wachstumsrate der Störung (Theorie)' },
    { id: 'energy', label: 'Rotationsenergie' },
    { id: 'angular', label: 'Betrag des Drehimpulses' },
    { id: 'flips', label: 'Umkippen (Vorzeichenwechsel von ω)' },
  ]);

  const dims = { a: 3, b: 2, c: 1 };
  let axis = 1;
  let omega0 = 4;
  let perturbationShare = 1e-3;
  let speed = 1;
  let inertia: Inertia = cuboidInertia(1, dims.a, dims.b, dims.c);
  let state: State = [0, 0, 0, 1, 0, 0, 0];
  let time = 0;
  let history: { time: number; w: [number, number, number] }[] = [];
  let sinceSample = 0;
  let energy0 = 1;
  let momentum0 = 1;
  let flips = 0;
  let lastSign = 1;
  let yaw = 0.6;
  let pitch = 0.5;
  let curves: [number, number, number][][] = [];
  let trace: [number, number, number][] = [];

  const reset = () => {
    inertia = cuboidInertia(1, dims.a, dims.b, dims.c);
    const perturbation = perturbationShare * omega0;
    const w: [number, number, number] = [perturbation, perturbation * 0.7, perturbation * 0.5];
    w[axis] = omega0;
    state = [w[0], w[1], w[2], 1, 0, 0, 0];
    time = 0;
    sinceSample = 0;
    history = [{ time: 0, w: [w[0], w[1], w[2]] }];
    energy0 = rotationalEnergy(inertia, state);
    momentum0 = angularMomentumMagnitude(inertia, state);
    flips = 0;
    lastSign = Math.sign(state[axis] ?? 1) || 1;
    curves = polhodes(inertia);
    const l = [inertia.i1 * w[0], inertia.i2 * w[1], inertia.i3 * w[2]];
    const norm = Math.hypot(...l);
    trace = [[l[0]! / norm, l[1]! / norm, l[2]! / norm]];
    draw();
  };

  const shape = kit.controls.select({
    id: 'shape',
    label: 'Körper',
    options: [
      { value: 'custom', label: 'Eigene Kantenlängen' },
      ...SHAPES.map((s) => ({ value: s.id, label: s.label })),
    ],
    value: 'racket',
    onChange: (value) => {
      const chosen = SHAPES.find((s) => s.id === value);
      if (!chosen) return;
      dims.a = chosen.a;
      dims.b = chosen.b;
      dims.c = chosen.c;
      sliders.forEach((slider, index) => slider.set([dims.a, dims.b, dims.c][index]!));
      reset();
    },
  });
  const sliders = (['a', 'b', 'c'] as const).map((key, index) =>
    kit.controls.slider({
      id: `dim-${key}`,
      label: `Kantenlänge entlang Achse ${index + 1}`,
      unit: '',
      min: 0.2,
      max: 4,
      step: 0.1,
      value: dims[key],
      onChange: (value) => {
        dims[key] = value;
        shape.set('custom');
        reset();
      },
    }),
  );
  kit.controls.select({
    id: 'axis',
    label: 'Anfangsdrehung um die Achse',
    options: [
      { value: '0', label: 'Achse 1 (entlang a)' },
      { value: '1', label: 'Achse 2 (entlang b)' },
      { value: '2', label: 'Achse 3 (entlang c)' },
    ],
    value: String(axis),
    onChange: (value) => {
      axis = Number(value);
      reset();
    },
  });
  kit.controls.slider({
    id: 'omega',
    label: 'Anfangswinkelgeschwindigkeit',
    unit: 'rad/s',
    min: 1,
    max: 8,
    step: 0.5,
    value: omega0,
    onChange: (value) => {
      omega0 = value;
      reset();
    },
  });
  kit.controls.select({
    id: 'perturbation',
    label: 'Größe der Störung (Anteil an ω)',
    options: [
      { value: '0.1', label: '10 %' },
      { value: '0.001', label: '0,1 %' },
      { value: '1e-6', label: '10⁻⁶' },
    ],
    value: '0.001',
    onChange: (value) => {
      perturbationShare = Number(value);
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
  kit.controls.buttons([
    { label: 'Pause', primary: true, onClick: () => (loop.running ? pause() : play()) },
    { label: 'Neu starten', onClick: reset },
  ]);
  const toggle = root.querySelector<HTMLButtonElement>('[data-controls] .button-row button');
  kit.controls.hint(
    'Wähle Achse 2 mit sehr kleiner Störung: Das Objekt dreht sich zunächst stabil und kippt dann plötzlich um, immer wieder. Bei Achse 1 oder 3 bleibt es stabil. Ziehen im oberen Bild dreht die Ansicht.',
  );

  const canvas = kit.canvas('body');
  canvas.style.touchAction = 'none';
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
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
  const stop = () => {
    dragging = false;
  };
  canvas.addEventListener('pointerup', stop);
  canvas.addEventListener('pointercancel', stop);

  const loop = createLoop((seconds) => {
    const count = Math.min(600, Math.max(1, Math.round((seconds * speed) / DT)));
    for (let i = 0; i < count; i += 1) {
      state = step(inertia, state, DT);
      time += DT;
      sinceSample += DT;
      const sign = Math.sign(state[axis] ?? 1) || lastSign;
      if (sign !== lastSign) {
        flips += 1;
        lastSign = sign;
      }
      if (sinceSample >= 0.02) {
        sinceSample = 0;
        history.push({ time, w: [state[0], state[1], state[2]] });
        const l = [inertia.i1 * state[0], inertia.i2 * state[1], inertia.i3 * state[2]];
        const norm = Math.hypot(...l);
        trace.push([l[0]! / norm, l[1]! / norm, l[2]! / norm]);
        if (trace.length > 4000) trace.shift();
        if (history.length > 4000) history.shift();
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

  const draw = () => {
    const palette = kit.palette();
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    const view = (v: readonly number[]) => {
      const x1 = v[0]! * cosY - v[1]! * sinY;
      const y1 = v[0]! * sinY + v[1]! * cosY;
      return { x: x1, y: v[2]! * cosP - y1 * sinP, depth: y1 * cosP + v[2]! * sinP };
    };

    const { ctx, width, height } = kit.surface('body');
    ctx.clearRect(0, 0, width, height);
    const longest = Math.max(dims.a, dims.b, dims.c);
    const scale = (0.5 * Math.min(width, height)) / longest;
    const cx = width / 2;
    const cy = height / 2;
    const P = (v: readonly number[]) => {
      const p = view(v);
      return { x: cx + scale * p.x, y: cy - scale * p.y, depth: p.depth };
    };
    const rot = rotationMatrix(state);
    const toSpace = (v: readonly number[]) => [
      rot[0]![0]! * v[0]! + rot[0]![1]! * v[1]! + rot[0]![2]! * v[2]!,
      rot[1]![0]! * v[0]! + rot[1]![1]! * v[1]! + rot[1]![2]! * v[2]!,
      rot[2]![0]! * v[0]! + rot[2]![1]! * v[1]! + rot[2]![2]! * v[2]!,
    ];
    const half = [dims.a / 2, dims.b / 2, dims.c / 2];
    const faces: { axis: number; sign: number }[] = [];
    for (let k = 0; k < 3; k += 1) for (const sign of [-1, 1]) faces.push({ axis: k, sign });
    const faceInfo = faces.map((face) => {
      const normal = [0, 0, 0];
      normal[face.axis] = face.sign;
      const corners: number[][] = [];
      const u = (face.axis + 1) % 3;
      const v = (face.axis + 2) % 3;
      for (const [su, sv] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const) {
        const corner = [0, 0, 0];
        corner[face.axis] = face.sign * half[face.axis]!;
        corner[u] = su * half[u]!;
        corner[v] = sv * half[v]!;
        corners.push(toSpace(corner));
      }
      const centerSpace = toSpace(normal.map((n, i) => n * half[i]!));
      return { face, corners, depth: P(centerSpace).depth };
    });
    faceInfo.sort((p, q) => p.depth - q.depth);
    for (const { face, corners } of faceInfo) {
      ctx.fillStyle = AXIS_COLORS[face.axis]!;
      ctx.globalAlpha = face.sign > 0 ? 0.55 : 0.3;
      ctx.beginPath();
      corners.forEach((corner, i) => {
        const p = P(corner);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = palette.text;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    const arrow = (vector: readonly number[], color: string, label: string, length: number) => {
      const norm = Math.hypot(...vector) || 1;
      const tip = P(vector.map((value) => (value / norm) * length));
      const origin = P([0, 0, 0]);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.lineTo(tip.x, tip.y);
      ctx.stroke();
      const angle = Math.atan2(tip.y - origin.y, tip.x - origin.x);
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.lineTo(tip.x - 10 * Math.cos(angle - 0.4), tip.y - 10 * Math.sin(angle - 0.4));
      ctx.lineTo(tip.x - 10 * Math.cos(angle + 0.4), tip.y - 10 * Math.sin(angle + 0.4));
      ctx.closePath();
      ctx.fill();
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(label, tip.x + 6, tip.y - 6);
    };
    arrow(angularMomentumSpace(inertia, state), palette.text, 'L', longest * 1.1);
    arrow(toSpace([state[0], state[1], state[2]]), palette.d, 'ω', longest * 0.9);

    const omegaMax = Math.max(omega0 * 1.2, 1);
    const tMax = Math.max(time, WINDOW);
    const plot = new Plot(
      kit.surface('omega'),
      { xMin: tMax - WINDOW, xMax: tMax, yMin: -omegaMax, yMax: omegaMax },
      palette,
      {
        x: 'Zeit t in s',
        y: 'ω in rad/s',
        formatX: (v) => formatNumber(v, 0),
        formatY: (v) => formatNumber(v, 0),
      },
    );
    const visible = history.filter((s) => s.time >= tMax - WINDOW - 0.1);
    for (let k = 0; k < 3; k += 1) {
      plot.line(
        visible.map((s) => [s.time, s.w[k]!] as const),
        AXIS_COLORS[k]!,
        2,
      );
    }
    plot.text('ω₁', tMax - WINDOW * 0.04, omegaMax * 0.88, AXIS_COLORS[0], 'right');
    plot.text('ω₂', tMax - WINDOW * 0.04, omegaMax * 0.74, AXIS_COLORS[1], 'right');
    plot.text('ω₃', tMax - WINDOW * 0.04, omegaMax * 0.6, AXIS_COLORS[2], 'right');

    const sphere = kit.surface('sphere');
    sphere.ctx.clearRect(0, 0, sphere.width, sphere.height);
    const radius = 0.42 * Math.min(sphere.width, sphere.height);
    const sx = sphere.width / 2;
    const sy = sphere.height / 2;
    sphere.ctx.strokeStyle = palette.grid;
    sphere.ctx.lineWidth = 1;
    sphere.ctx.beginPath();
    sphere.ctx.arc(sx, sy, radius, 0, Math.PI * 2);
    sphere.ctx.stroke();
    const S = (v: readonly number[]) => {
      const p = view(v);
      return { x: sx + radius * p.x, y: sy - radius * p.y, depth: p.depth };
    };
    sphere.ctx.lineWidth = 1;
    for (const curve of curves) {
      sphere.ctx.strokeStyle = palette.axis;
      sphere.ctx.globalAlpha = 0.55;
      sphere.ctx.beginPath();
      let drawing = false;
      for (const point of curve) {
        const p = S(point);
        if (p.depth < 0) {
          drawing = false;
          continue;
        }
        if (drawing) sphere.ctx.lineTo(p.x, p.y);
        else sphere.ctx.moveTo(p.x, p.y);
        drawing = true;
      }
      sphere.ctx.stroke();
    }
    sphere.ctx.globalAlpha = 1;
    sphere.ctx.strokeStyle = palette.d;
    sphere.ctx.lineWidth = 2.4;
    sphere.ctx.beginPath();
    let on = false;
    for (const point of trace) {
      const p = S(point);
      if (p.depth < 0) {
        on = false;
        continue;
      }
      if (on) sphere.ctx.lineTo(p.x, p.y);
      else sphere.ctx.moveTo(p.x, p.y);
      on = true;
    }
    sphere.ctx.stroke();
    for (let k = 0; k < 3; k += 1) {
      const e = [0, 0, 0];
      e[k] = 1;
      for (const sign of [1, -1]) {
        const p = S(e.map((v) => v * sign));
        if (p.depth < 0) continue;
        sphere.ctx.fillStyle = AXIS_COLORS[k]!;
        sphere.ctx.beginPath();
        sphere.ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        sphere.ctx.fill();
        if (sign === 1) {
          sphere.ctx.fillStyle = palette.text;
          sphere.ctx.font = '12px system-ui, sans-serif';
          sphere.ctx.fillText(`Achse ${k + 1}`, p.x + 7, p.y - 6);
        }
      }
    }

    const middle = intermediateAxis(inertia);
    const moments = [inertia.i1, inertia.i2, inertia.i3];
    const smallest = moments.indexOf(Math.min(...moments));
    const spinAxisName =
      axis === middle
        ? 'mittlere Trägheit (labil)'
        : axis === smallest
          ? 'kleinste Trägheit (stabil)'
          : 'größte Trägheit (stabil)';
    axis === middle
      ? 'mittlere (labil)'
      : (inertia.i1 === Math.min(inertia.i1, inertia.i2, inertia.i3) && axis === 0) ||
          axis ===
            [inertia.i1, inertia.i2, inertia.i3].indexOf(
              Math.min(inertia.i1, inertia.i2, inertia.i3),
            )
        ? 'kleinste Trägheit (stabil)'
        : 'größte Trägheit (stabil)';
    kit.setReadout(
      'inertia',
      `${formatNumber(inertia.i1, 3)}, ${formatNumber(inertia.i2, 3)}, ${formatNumber(inertia.i3, 3)}`,
    );
    kit.setReadout('axis', `Achse ${axis + 1}: ${spinAxisName}`);
    kit.setReadout(
      'rate',
      axis === middle
        ? `${formatNumber(instabilityRate(inertia, omega0), 2)} 1/s`
        : 'keine (stabile Achse)',
    );
    kit.setReadout(
      'energy',
      `${formatNumber(rotationalEnergy(inertia, state), 4)} J (Abweichung ${formatNumber(((rotationalEnergy(inertia, state) - energy0) / energy0) * 100, 6)} %)`,
    );
    kit.setReadout(
      'angular',
      `${formatNumber(angularMomentumMagnitude(inertia, state), 4)} (Abweichung ${formatNumber(((angularMomentumMagnitude(inertia, state) - momentum0) / momentum0) * 100, 6)} %)`,
    );
    kit.setReadout('flips', String(flips));
  };

  kit.render(draw);
  reset();
  if (prefersReducedMotion()) pause();
  else play();
}
