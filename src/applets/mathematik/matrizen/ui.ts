import { formatNumber, mountKit } from '../../../lib/kit';
import {
  IDENTITY,
  PRESETS,
  apply,
  determinant,
  eigen,
  inverse,
  multiply,
  rank,
  trace,
  type Matrix,
  type Vec,
} from './matrix';

const F_SHAPE: Vec[] = [
  [0, 0],
  [0.25, 0],
  [0.25, 0.35],
  [0.6, 0.35],
  [0.6, 0.55],
  [0.25, 0.55],
  [0.25, 0.8],
  [0.75, 0.8],
  [0.75, 1],
  [0, 1],
];

const show = (m: Matrix) =>
  `(${formatNumber(m[0][0], 2)} ${formatNumber(m[0][1], 2)} | ${formatNumber(m[1][0], 2)} ${formatNumber(m[1][1], 2)})`;

export function mountMatrices(root: HTMLElement): void {
  const kit = mountKit(root, [
    { id: 'det', label: 'Determinante' },
    { id: 'trace', label: 'Spur' },
    { id: 'rank', label: 'Rang' },
    { id: 'eigen', label: 'Eigenwerte' },
    { id: 'inverse', label: 'Inverse' },
    { id: 'product', label: 'AB und BA' },
  ]);

  const entries = [2, 0, 0, 0.5];
  let morph = 1;
  let showEigen = true;
  let showCircle = true;
  let showCompose = true;
  let other: Matrix = PRESETS[2]!.matrix;

  const sliders: ReturnType<typeof kit.controls.slider>[] = [];
  const matrix = (): Matrix => [
    [entries[0]!, entries[1]!],
    [entries[2]!, entries[3]!],
  ];

  const presetSelect = kit.controls.select({
    id: 'preset',
    label: 'Matrix A (Beispiele)',
    options: [
      { value: 'custom', label: 'Eigene Werte' },
      ...PRESETS.map((p) => ({ value: p.id, label: p.label })),
    ],
    value: 'scale',
    onChange: (value) => {
      const preset = PRESETS.find((p) => p.id === value);
      if (!preset) return;
      entries.splice(
        0,
        4,
        preset.matrix[0][0],
        preset.matrix[0][1],
        preset.matrix[1][0],
        preset.matrix[1][1],
      );
      sliders.forEach((slider, index) => slider.set(entries[index]!));
      draw();
    },
  });
  const labels = ['a₁₁', 'a₁₂', 'a₂₁', 'a₂₂'];
  labels.forEach((label, index) => {
    sliders.push(
      kit.controls.slider({
        id: `a${index}`,
        label: `Eintrag ${label}`,
        unit: '',
        min: -3,
        max: 3,
        step: 0.1,
        value: entries[index]!,
        onChange: (value) => {
          entries[index] = value;
          presetSelect.set('custom');
          draw();
        },
      }),
    );
  });
  kit.controls.slider({
    id: 'morph',
    label: 'Übergang von der Einheitsmatrix zu A',
    unit: '',
    min: 0,
    max: 1,
    step: 0.01,
    value: morph,
    onChange: (value) => {
      morph = value;
      draw();
    },
  });
  kit.controls.checkbox('Eigenrichtungen zeigen', showEigen, (value) => {
    showEigen = value;
    draw();
  });
  kit.controls.checkbox('Einheitskreis zeigen', showCircle, (value) => {
    showCircle = value;
    draw();
  });
  kit.controls.checkbox('Hintereinanderausführung mit B zeigen', showCompose, (value) => {
    showCompose = value;
    draw();
  });
  kit.controls.select({
    id: 'other',
    label: 'Matrix B',
    options: PRESETS.map((p) => ({ value: p.id, label: p.label })),
    value: 'rot90',
    onChange: (value) => {
      other = PRESETS.find((p) => p.id === value)?.matrix ?? other;
      draw();
    },
  });
  kit.controls.hint(
    'Die Spalten der Matrix sind die Bilder der Einheitsvektoren (blau und rot). Das Einheitsquadrat wird zum Parallelogramm, seine Fläche wächst um |det A|.',
  );

  const drawTransform = () => {
    const palette = kit.palette();
    const { ctx, width, height } = kit.surface('transform');
    ctx.clearRect(0, 0, width, height);
    const a = matrix();
    const current: Matrix = [
      [
        (1 - morph) * IDENTITY[0][0] + morph * a[0][0],
        (1 - morph) * IDENTITY[0][1] + morph * a[0][1],
      ],
      [
        (1 - morph) * IDENTITY[1][0] + morph * a[1][0],
        (1 - morph) * IDENTITY[1][1] + morph * a[1][1],
      ],
    ];
    let extent = 3;
    for (const p of [
      apply(current, [1, 1]),
      apply(current, [1, 0]),
      apply(current, [0, 1]),
      apply(current, [1, -1]),
    ]) {
      extent = Math.max(extent, Math.abs(p[0]) * 1.15, Math.abs(p[1]) * 1.15);
    }
    extent = Math.min(extent, 12);
    const scale = Math.min(width, height) / (2 * extent);
    const X = (x: number) => width / 2 + x * scale;
    const Y = (y: number) => height / 2 - y * scale;
    const range = Math.ceil(extent * 2);

    ctx.lineWidth = 1;
    ctx.strokeStyle = palette.grid;
    ctx.beginPath();
    for (let k = -range; k <= range; k += 1) {
      ctx.moveTo(X(k), Y(-range));
      ctx.lineTo(X(k), Y(range));
      ctx.moveTo(X(-range), Y(k));
      ctx.lineTo(X(range), Y(k));
    }
    ctx.stroke();
    ctx.strokeStyle = palette.axis;
    ctx.beginPath();
    ctx.moveTo(0, Y(0));
    ctx.lineTo(width, Y(0));
    ctx.moveTo(X(0), 0);
    ctx.lineTo(X(0), height);
    ctx.stroke();

    const line = (from: Vec, to: Vec, color: string, widthPx: number) => {
      const p = apply(current, from);
      const q = apply(current, to);
      ctx.strokeStyle = color;
      ctx.lineWidth = widthPx;
      ctx.beginPath();
      ctx.moveTo(X(p[0]), Y(p[1]));
      ctx.lineTo(X(q[0]), Y(q[1]));
      ctx.stroke();
    };
    ctx.globalAlpha = 0.45;
    for (let k = -range; k <= range; k += 1) {
      line([k, -range], [k, range], '#2563eb', 1.1);
      line([-range, k], [range, k], '#dc2626', 1.1);
    }
    ctx.globalAlpha = 1;

    const square: Vec[] = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ];
    const corners = square.map((p) => apply(current, p));
    ctx.fillStyle = 'rgba(22,163,74,0.25)';
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    corners.forEach((p, index) =>
      index === 0 ? ctx.moveTo(X(p[0]), Y(p[1])) : ctx.lineTo(X(p[0]), Y(p[1])),
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (showCircle) {
      ctx.strokeStyle = palette.c;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 120; i += 1) {
        const t = (2 * Math.PI * i) / 120;
        const p = apply(current, [Math.cos(t), Math.sin(t)]);
        if (i === 0) ctx.moveTo(X(p[0]), Y(p[1]));
        else ctx.lineTo(X(p[0]), Y(p[1]));
      }
      ctx.stroke();
    }

    if (showEigen) {
      const result = eigen(current);
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = palette.d;
      ctx.lineWidth = 2;
      for (const v of result.vectors) {
        ctx.beginPath();
        ctx.moveTo(X(-v[0] * extent * 2), Y(-v[1] * extent * 2));
        ctx.lineTo(X(v[0] * extent * 2), Y(v[1] * extent * 2));
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    const arrow = (v: Vec, color: string) => {
      const tipX = X(v[0]);
      const tipY = Y(v[1]);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(X(0), Y(0));
      ctx.lineTo(tipX, tipY);
      ctx.stroke();
      const angle = Math.atan2(tipY - Y(0), tipX - X(0));
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(tipX - 11 * Math.cos(angle - 0.4), tipY - 11 * Math.sin(angle - 0.4));
      ctx.lineTo(tipX - 11 * Math.cos(angle + 0.4), tipY - 11 * Math.sin(angle + 0.4));
      ctx.closePath();
      ctx.fill();
    };
    arrow(apply(current, [1, 0]), '#2563eb');
    arrow(apply(current, [0, 1]), '#dc2626');
  };

  const drawCompose = () => {
    const canvas = kit.canvas('compose');
    const holder = canvas.closest<HTMLElement>('section');
    if (holder) holder.hidden = !showCompose;
    if (!showCompose) return;
    const palette = kit.palette();
    const { ctx, width, height } = kit.surface('compose');
    ctx.clearRect(0, 0, width, height);
    const a = matrix();
    const panels: { title: string; m: Matrix }[] = [
      { title: 'AB: erst B, dann A', m: multiply(a, other) },
      { title: 'BA: erst A, dann B', m: multiply(other, a) },
    ];
    const panelWidth = width / 2;
    const size = Math.min(panelWidth, height) - 30;
    panels.forEach((panel, index) => {
      const cx = index * panelWidth + panelWidth / 2;
      const cy = height / 2 + 6;
      let extent = 2;
      for (const p of F_SHAPE) {
        const q = apply(panel.m, p);
        extent = Math.max(extent, Math.abs(q[0]) * 1.1, Math.abs(q[1]) * 1.1);
      }
      extent = Math.min(extent, 12);
      const scale = size / (2 * extent);
      const X = (x: number) => cx + x * scale;
      const Y = (y: number) => cy - y * scale;
      ctx.strokeStyle = palette.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - size / 2, cy);
      ctx.lineTo(cx + size / 2, cy);
      ctx.moveTo(cx, cy - size / 2);
      ctx.lineTo(cx, cy + size / 2);
      ctx.stroke();
      const polygon = (m: Matrix, fill: string, stroke: string) => {
        ctx.beginPath();
        F_SHAPE.forEach((p, i) => {
          const q = apply(m, p);
          if (i === 0) ctx.moveTo(X(q[0]), Y(q[1]));
          else ctx.lineTo(X(q[0]), Y(q[1]));
        });
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2;
        ctx.stroke();
      };
      polygon(IDENTITY, 'rgba(128,128,128,0.2)', palette.muted);
      polygon(panel.m, 'rgba(37,99,235,0.3)', '#2563eb');
      ctx.fillStyle = palette.text;
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(panel.title, cx, 16);
    });
  };

  const draw = () => {
    drawTransform();
    drawCompose();
    const a = matrix();
    const d = determinant(a);
    kit.setReadout(
      'det',
      `${formatNumber(d, 3)} ${d < 0 ? '(Orientierung kehrt sich um)' : d === 0 ? '(Fläche wird 0)' : ''}`.trim(),
    );
    kit.setReadout('trace', formatNumber(trace(a), 3));
    kit.setReadout('rank', String(rank(a)));
    const result = eigen(a);
    kit.setReadout(
      'eigen',
      result.kind === 'komplex'
        ? `${formatNumber(result.values[0], 3)} ± ${formatNumber(result.imaginary, 3)} i (komplex)`
        : result.values[0] === result.values[1]
          ? `${formatNumber(result.values[0], 3)} (doppelt, ${result.independent} Eigenvektor${result.independent === 1 ? '' : 'en'})`
          : `${formatNumber(result.values[0], 3)} und ${formatNumber(result.values[1], 3)}`,
    );
    const inv = inverse(a);
    kit.setReadout('inverse', inv ? show(inv) : 'existiert nicht (det A = 0)');
    kit.setReadout('product', `AB = ${show(multiply(a, other))}, BA = ${show(multiply(other, a))}`);
  };

  kit.render(draw);
}
