import { createLoop, formatNumber, mountKit, prefersReducedMotion } from '../../../lib/kit';
import { Plot } from '../../../lib/plot';
import {
  GRAVITY,
  add,
  angularMomentum,
  apply,
  axisInBase,
  baseMatrix,
  constantTorque,
  cross,
  discMoment,
  gimbalAngles,
  heavyTorque,
  idealForces,
  innerAxisInBase,
  length,
  normalize,
  outerRateForPitch,
  precessionRate,
  rotorAxisInBase,
  scale,
  stepAngularMomentum,
  type Vec3,
} from './gimbal';

type Mode = 'ideal' | 'torque' | 'heavy';

const ROTOR_MASS = 0.5;
const ROTOR_RADIUS = 0.08;
const SPIN_MOMENT = discMoment(ROTOR_MASS, ROTOR_RADIUS);
const toRad = (degrees: number) => (degrees * Math.PI) / 180;
const toDeg = (radians: number) => (radians * 180) / Math.PI;
const direction = (azimuth: number, elevation: number): Vec3 => [
  Math.cos(elevation) * Math.cos(azimuth),
  Math.cos(elevation) * Math.sin(azimuth),
  Math.sin(elevation),
];

export function mountGimbal(root: HTMLElement): void {
  const kit = mountKit(root, [
    { id: 'axis', label: 'Richtung der Drehimpulsachse im Raum' },
    { id: 'momentum', label: 'Betrag des Drehimpulses' },
    { id: 'angles', label: 'Kardanwinkel α (außen), β (innen)' },
    { id: 'lock', label: 'Abstand zum Gimbal Lock' },
    { id: 'rate', label: 'Nötige Drehrate des äußeren Rahmens' },
    { id: 'force', label: 'Resultierende Kraft' },
    { id: 'torque', label: 'Drehmoment um den Massenmittelpunkt' },
    { id: 'law', label: 'Erwartung nach dL/dt = M' },
  ]);

  let mode: Mode = 'ideal';
  let spin = 30;
  let yaw = 0;
  let pitch = 0;
  let roll = 0;
  let elevation0 = 0;
  let azimuth0 = 0;
  let torqueSize = 0.01;
  let torqueAzimuth = 0;
  let torqueElevation = 0;
  let addedMass = 0.1;
  let addedDistance = 0.05;
  let timeLapse = 10;
  let showForces = true;
  let camYaw = 0.7;
  let camPitch = 0.35;
  let time = 0;
  let spinAngle = 0;
  let momentum: Vec3 = [0, 1, 0];
  let start: Vec3 = [0, 1, 0];

  const spinMoment = () => SPIN_MOMENT * 2 * Math.PI * spin;
  const initialAxis = () => direction(toRad(azimuth0 + 90), toRad(elevation0));
  const torqueVector = (): Vec3 =>
    scale(direction(toRad(torqueAzimuth), toRad(torqueElevation)), torqueSize);
  const currentTorque = (l: Vec3): Vec3 => {
    if (mode === 'torque') return torqueVector();
    if (mode === 'heavy') return heavyTorque(addedMass, addedDistance)(l);
    return [0, 0, 0];
  };

  const reset = () => {
    start = initialAxis();
    momentum = angularMomentum(SPIN_MOMENT, 2 * Math.PI * spin, start);
    time = 0;
    draw();
  };

  kit.controls.select({
    id: 'mode',
    label: 'Versuch',
    options: [
      { value: 'ideal', label: 'Ideal: Massenmittelpunkt im Schnittpunkt, drehmomentfrei' },
      { value: 'torque', label: 'Mit äußerem Drehmoment (Zug oder Stoß am Rahmen)' },
      { value: 'heavy', label: 'Mit Zusatzgewicht an der Achse (Kreisel wird schwer)' },
    ],
    value: mode,
    onChange: (value) => {
      mode = value as Mode;
      reset();
    },
  });
  kit.controls.slider({
    id: 'spin',
    label: 'Rotordrehzahl',
    unit: 'U/s',
    min: 5,
    max: 80,
    step: 1,
    value: spin,
    onChange: (value) => {
      spin = value;
      reset();
    },
  });
  kit.controls.slider({
    id: 'yaw',
    label: 'Ständer drehen um die Senkrechte (Gier)',
    unit: '°',
    min: -180,
    max: 180,
    step: 1,
    value: yaw,
    onChange: (value) => {
      yaw = value;
      draw();
    },
  });
  kit.controls.slider({
    id: 'pitch',
    label: 'Ständer kippen (Nicken)',
    unit: '°',
    min: -180,
    max: 180,
    step: 1,
    value: pitch,
    onChange: (value) => {
      pitch = value;
      draw();
    },
  });
  kit.controls.slider({
    id: 'roll',
    label: 'Ständer rollen',
    unit: '°',
    min: -180,
    max: 180,
    step: 1,
    value: roll,
    onChange: (value) => {
      roll = value;
      draw();
    },
  });
  kit.controls.slider({
    id: 'elevation',
    label: 'Anfangsneigung der Rotorachse',
    unit: '°',
    min: -90,
    max: 90,
    step: 1,
    value: elevation0,
    onChange: (value) => {
      elevation0 = value;
      reset();
    },
  });
  kit.controls.slider({
    id: 'torque',
    label: 'Äußeres Drehmoment M',
    unit: 'N m',
    min: 0,
    max: 0.05,
    step: 0.001,
    value: torqueSize,
    onChange: (value) => {
      torqueSize = value;
      draw();
    },
  });
  kit.controls.slider({
    id: 'torque-azimuth',
    label: 'Richtung von M: Azimut',
    unit: '°',
    min: -180,
    max: 180,
    step: 5,
    value: torqueAzimuth,
    onChange: (value) => {
      torqueAzimuth = value;
      draw();
    },
  });
  kit.controls.slider({
    id: 'torque-elevation',
    label: 'Richtung von M: Höhe',
    unit: '°',
    min: -90,
    max: 90,
    step: 5,
    value: torqueElevation,
    onChange: (value) => {
      torqueElevation = value;
      draw();
    },
  });
  kit.controls.slider({
    id: 'mass',
    label: 'Zusatzmasse',
    unit: 'g',
    min: 10,
    max: 300,
    step: 10,
    value: addedMass * 1000,
    onChange: (value) => {
      addedMass = value / 1000;
      draw();
    },
  });
  kit.controls.slider({
    id: 'distance',
    label: 'Abstand der Zusatzmasse vom Schnittpunkt',
    unit: 'cm',
    min: 1,
    max: 10,
    step: 0.5,
    value: addedDistance * 100,
    onChange: (value) => {
      addedDistance = value / 100;
      draw();
    },
  });
  kit.controls.slider({
    id: 'lapse',
    label: 'Zeitraffer',
    unit: '×',
    min: 1,
    max: 60,
    step: 1,
    value: timeLapse,
    onChange: (value) => {
      timeLapse = value;
    },
  });
  kit.controls.checkbox('Kräfte und Drehmoment zeigen', showForces, (value) => {
    showForces = value;
    draw();
  });
  kit.controls.buttons([
    { label: 'Pause', primary: true, onClick: () => (loop.running ? pause() : play()) },
    { label: 'Neu starten', onClick: reset },
  ]);
  const toggle = root.querySelector<HTMLButtonElement>('[data-controls] .button-row button');
  kit.controls.hint(
    'Kippe, drehe und rolle den Ständer: Im idealen Versuch bleibt die Drehimpulsachse im Raum fest, nur die Rahmen folgen. Ziehen im Bild dreht die Kamera. Die Rotordrehung ist stark verlangsamt gezeichnet.',
  );

  const canvas = kit.canvas('rig');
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
    camYaw += (event.clientX - lastX) * 0.01;
    camPitch = Math.max(-1.5, Math.min(1.5, camPitch + (event.clientY - lastY) * 0.01));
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
    const total = seconds * timeLapse;
    const steps = Math.max(1, Math.ceil(total / 0.05));
    const h = total / steps;
    for (let i = 0; i < steps; i += 1) {
      if (mode === 'torque')
        momentum = stepAngularMomentum(momentum, constantTorque(torqueVector()), h);
      else if (mode === 'heavy')
        momentum = stepAngularMomentum(momentum, heavyTorque(addedMass, addedDistance), h);
      time += h;
    }
    spinAngle += seconds * Math.min(spin, 20) * 0.6;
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
    const axisWorld = normalize(momentum);
    const base = baseMatrix(toRad(yaw), toRad(pitch), toRad(roll));
    const inBase = axisInBase(base, axisWorld);
    const angles = gimbalAngles(inBase);

    const { ctx, width, height } = kit.surface('rig');
    ctx.clearRect(0, 0, width, height);
    const cosY = Math.cos(camYaw);
    const sinY = Math.sin(camYaw);
    const cosP = Math.cos(camPitch);
    const sinP = Math.sin(camPitch);
    const unit = 0.34 * Math.min(width, height);
    const P = (v: Vec3) => {
      const x1 = v[0] * cosY - v[1] * sinY;
      const y1 = v[0] * sinY + v[1] * cosY;
      return {
        x: width / 2 + unit * x1 * 0.8,
        y: height / 2 - unit * 0.8 * (v[2] * cosP - y1 * sinP),
      };
    };
    const world = (v: Vec3): Vec3 => apply(base, v);
    const line = (a: Vec3, b: Vec3, color: string, widthPx = 2, dash: number[] = []) => {
      const p = P(a);
      const q = P(b);
      ctx.strokeStyle = color;
      ctx.lineWidth = widthPx;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    const circle = (
      center: Vec3,
      u: Vec3,
      v: Vec3,
      radius: number,
      color: string,
      widthPx: number,
      fill?: string,
    ) => {
      ctx.beginPath();
      for (let i = 0; i <= 72; i += 1) {
        const t = (2 * Math.PI * i) / 72;
        const point = world(
          add(center, add(scale(u, radius * Math.cos(t)), scale(v, radius * Math.sin(t)))),
        );
        const p = P(point);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = widthPx;
      ctx.stroke();
    };
    const arrow = (from: Vec3, to: Vec3, color: string, label: string) => {
      line(from, to, color, 2.6);
      const p = P(from);
      const q = P(to);
      const angle = Math.atan2(q.y - p.y, q.x - p.x);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(q.x, q.y);
      ctx.lineTo(q.x - 10 * Math.cos(angle - 0.4), q.y - 10 * Math.sin(angle - 0.4));
      ctx.lineTo(q.x - 10 * Math.cos(angle + 0.4), q.y - 10 * Math.sin(angle + 0.4));
      ctx.closePath();
      ctx.fill();
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(label, q.x + 6, q.y - 6);
    };

    line([0, 0, -1.6], [0, 0, 1.6], palette.grid, 1, [4, 4]);
    const zero: Vec3 = [0, 0, 0];
    const xi = innerAxisInBase(angles.alpha);
    const zb: Vec3 = [0, 0, 1];
    const sb = rotorAxisInBase(angles.alpha, angles.beta);
    const w = normalize(cross(sb, xi));

    const plate = 0.8;
    const plateZ = -1.3;
    const corners: Vec3[] = [
      [-plate, -plate, plateZ],
      [plate, -plate, plateZ],
      [plate, plate, plateZ],
      [-plate, plate, plateZ],
    ];
    ctx.beginPath();
    corners.forEach((c, i) => {
      const p = P(world(c));
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.fillStyle = 'rgba(128,128,128,0.25)';
    ctx.fill();
    ctx.strokeStyle = palette.muted;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    line(world([0, 0, plateZ]), world([0, 0, -1]), palette.text, 4);
    line(world([0, 0, 1]), world([0, 0, 1.15]), palette.text, 4);

    circle(zero, xi, zb, 1.0, palette.axis, 3.2);
    circle(zero, xi, sb, 0.76, palette.b, 3);
    circle(zero, xi, w, 0.5, palette.a, 2.4, 'rgba(37,99,235,0.18)');
    for (let k = 0; k < 4; k += 1) {
      const t = spinAngle + (k * Math.PI) / 2;
      const end = add(scale(xi, 0.5 * Math.cos(t)), scale(w, 0.5 * Math.sin(t)));
      line(zero, world(end), palette.a, 1.6);
    }
    line(world(scale(sb, -0.76)), world(scale(sb, 0.76)), palette.text, 3);
    line(world(scale(xi, -1)), world(scale(xi, 1)), palette.muted, 2, [5, 4]);
    ctx.fillStyle = palette.text;
    const hub = P(world(zero));
    ctx.beginPath();
    ctx.arc(hub.x, hub.y, 4, 0, Math.PI * 2);
    ctx.fill();

    const extra = mode === 'heavy' ? scale(sb, addedDistance * 10) : zero;
    if (mode === 'heavy') {
      const p = P(world(extra));
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    arrow(zero, scale(axisWorld, 1.6), palette.d, 'L');
    arrow([-1.2, -1.2, -1.2], [-1.2, -1.2, -0.7], palette.muted, 'oben');

    if (showForces) {
      const weight = 0.7;
      if (mode === 'heavy') {
        const worldExtra = world(extra);
        arrow(worldExtra, add(worldExtra, [0, 0, -weight]), '#dc2626', 'm g');
        arrow([0, 0, 0], [0, 0, weight], '#16a34a', 'Stütze');
        const torque = currentTorque(momentum);
        if (length(torque) > 0) arrow([0, 0, 0], scale(normalize(torque), 1.0), '#9333ea', 'M');
      } else {
        const a = world(scale(sb, 0.76));
        const b = world(scale(sb, -0.76));
        arrow(zero, [0, 0, -weight], '#dc2626', 'm g');
        arrow(a, add(a, [0, 0, weight / 2]), '#16a34a', 'Lager');
        arrow(b, add(b, [0, 0, weight / 2]), '#16a34a', 'Lager');
        if (mode === 'torque')
          arrow([0, 0, 0], scale(normalize(torqueVector()), 1.0), '#9333ea', 'M');
      }
    }

    const sweep = new Plot(
      kit.surface('sweep'),
      { xMin: -180, xMax: 180, yMin: -180, yMax: 180 },
      palette,
      {
        x: 'Neigung des Ständers in Grad',
        y: 'Kardanwinkel in Grad',
        formatX: (v) => formatNumber(v, 0),
        formatY: (v) => formatNumber(v, 0),
      },
    );
    sweep.clipped((c) => {
      c.fillStyle = 'rgba(220,38,38,0.12)';
      for (let p = -180; p < 180; p += 1) {
        const g = gimbalAngles(
          axisInBase(baseMatrix(toRad(yaw), toRad(p), toRad(roll)), axisWorld),
        );
        if (Math.abs(toDeg(g.beta)) > 80)
          c.fillRect(sweep.x(p), sweep.top, sweep.x(p + 1) - sweep.x(p), sweep.height);
      }
    });
    const alphaPoints: [number, number][] = [];
    const betaPoints: [number, number][] = [];
    for (let p = -180; p <= 180; p += 1) {
      const g = gimbalAngles(axisInBase(baseMatrix(toRad(yaw), toRad(p), toRad(roll)), axisWorld));
      alphaPoints.push([p, toDeg(g.alpha)]);
      betaPoints.push([p, toDeg(g.beta)]);
    }
    const drawSplit = (points: [number, number][], color: string) => {
      let segment: [number, number][] = [];
      points.forEach((point, i) => {
        const before = points[i - 1];
        if (before && Math.abs(point[1] - before[1]) > 180) {
          sweep.line(segment, color, 2.2);
          segment = [];
        }
        segment.push(point);
      });
      sweep.line(segment, color, 2.2);
    };
    drawSplit(alphaPoints, palette.a);
    drawSplit(betaPoints, palette.c);
    sweep.line(
      [
        [pitch, -180],
        [pitch, 180],
      ],
      palette.muted,
      1.5,
      [5, 4],
    );
    sweep.text('α (äußerer Rahmen)', -176, 160, palette.a);
    sweep.text('β (innerer Rahmen)', -176, 135, palette.c);
    sweep.text('Rot: nahe Gimbal Lock (|β| > 80°)', 30, -165, palette.muted);

    const spherical = (v: Vec3) => ({
      azimuth: toDeg(Math.atan2(v[1], v[0])),
      elevation: toDeg(Math.asin(Math.max(-1, Math.min(1, v[2])))),
    });
    const sph = spherical(axisWorld);
    const forces = idealForces(ROTOR_MASS, axisWorld, 0.076);
    const torque = mode === 'ideal' ? forces.torque : currentTorque(momentum);
    kit.setReadout(
      'axis',
      `Azimut ${formatNumber(sph.azimuth, 1)}°, Höhe ${formatNumber(sph.elevation, 1)}°`,
    );
    kit.setReadout('momentum', `${formatNumber(length(momentum), 4)} kg m²/s`);
    kit.setReadout(
      'angles',
      `${formatNumber(toDeg(angles.alpha), 1)}°, ${formatNumber(toDeg(angles.beta), 1)}°`,
    );
    kit.setReadout(
      'lock',
      angles.margin < 0.02
        ? 'Gimbal Lock'
        : `${formatNumber(90 - Math.abs(toDeg(angles.beta)), 1)}°`,
    );
    const outerRate = Math.abs(
      toDeg(outerRateForPitch(axisWorld, toRad(yaw), toRad(pitch), toRad(roll), toRad(10))),
    );
    kit.setReadout(
      'rate',
      outerRate > 5000
        ? 'über alle Grenzen (Gimbal Lock)'
        : `${formatNumber(outerRate, 1)} °/s bei 10 °/s Kippen`,
    );
    const net = mode === 'heavy' ? ([0, 0, 0] as Vec3) : forces.force;
    kit.setReadout(
      'force',
      `${formatNumber(length(net), 6)} N (Gewicht ${formatNumber(ROTOR_MASS * GRAVITY, 2)} N wird getragen)`,
    );
    kit.setReadout('torque', `${formatNumber(length(torque), 5)} N m`);
    if (mode === 'ideal') kit.setReadout('law', 'M = 0, also dL/dt = 0: die Achse bleibt fest');
    else if (mode === 'torque')
      kit.setReadout(
        'law',
        `dL/dt = M: L ändert sich um ${formatNumber(length(torqueVector()), 4)} kg m²/s je Sekunde`,
      );
    else
      kit.setReadout(
        'law',
        `Präzession Ω = m g d/(I₃ ω₃) = ${formatNumber(precessionRate(addedMass, addedDistance, spinMoment()), 3)} rad/s`,
      );
  };

  kit.render(draw);
  reset();
  if (prefersReducedMotion()) pause();
  else play();
}
