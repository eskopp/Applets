import { formatNumber, mountKit } from '../../../lib/kit';
import {
  combine,
  coordinates,
  dependency,
  determinant3,
  isBasis,
  parseVector,
  rank,
  type V3,
} from './vectors';

const PRESETS: { id: string; label: string; vectors: string[]; w: string }[] = [
  { id: 'basis', label: 'Basis des R³', vectors: ['1 0 0', '1 1 0', '1 1 1', ''], w: '2 1 3' },
  {
    id: 'plane',
    label: 'Drei Vektoren in einer Ebene (abhängig)',
    vectors: ['1 0 0', '0 1 0', '1 1 0', ''],
    w: '2 -1 0',
  },
  {
    id: 'line',
    label: 'Parallele Vektoren (Gerade)',
    vectors: ['1 2 0', '2 4 0', '', ''],
    w: '3 6 0',
  },
  {
    id: 'two',
    label: 'Zwei unabhängige Vektoren (Ebene)',
    vectors: ['1 0 1', '0 1 1', '', ''],
    w: '1 2 3',
  },
  {
    id: 'four',
    label: 'Vier Vektoren im R³ (immer abhängig)',
    vectors: ['1 0 0', '0 1 0', '0 0 1', '1 1 1'],
    w: '2 3 4',
  },
  { id: 'tilted', label: 'Schiefe Basis', vectors: ['2 0 0', '1 2 0', '1 1 2', ''], w: '3 3 2' },
];

const COLORS = ['#2563eb', '#dc2626', '#16a34a', '#9333ea'];

export function mountVectorSpaces(root: HTMLElement): void {
  const kit = mountKit(root, [
    { id: 'rank', label: 'Dimension der linearen Hülle' },
    { id: 'independent', label: 'Linear unabhängig?' },
    { id: 'basis', label: 'Basis des R³?' },
    { id: 'relation', label: 'Abhängigkeitsrelation' },
    { id: 'coordinates', label: 'Koordinaten von w' },
    { id: 'det', label: 'Determinante (bei drei Vektoren)' },
  ]);

  const texts = PRESETS[0]!.vectors.slice();
  let wText = PRESETS[0]!.w;
  let yaw = 0.7;
  let pitch = 0.45;
  const fields: ReturnType<typeof kit.controls.text>[] = [];
  let wField: ReturnType<typeof kit.controls.text>;

  const preset = kit.controls.select({
    id: 'preset',
    label: 'Beispiel',
    options: [
      { value: 'custom', label: 'Eigene Eingabe' },
      ...PRESETS.map((p) => ({ value: p.id, label: p.label })),
    ],
    value: 'basis',
    onChange: (value) => {
      const chosen = PRESETS.find((p) => p.id === value);
      if (!chosen) return;
      chosen.vectors.forEach((text, index) => {
        texts[index] = text;
        fields[index]?.set(text);
      });
      wText = chosen.w;
      wField.set(wText);
      draw();
    },
  });
  texts.forEach((text, index) => {
    fields.push(
      kit.controls.text({
        id: `v${index + 1}`,
        label: `Vektor v${index + 1} (drei Zahlen)`,
        value: text,
        placeholder: index < 2 ? '1 0 0' : 'leer lassen zum Ausblenden',
        onChange: (value) => {
          texts[index] = value;
          preset.set('custom');
          draw();
        },
      }),
    );
  });
  wField = kit.controls.text({
    id: 'w',
    label: 'Zielvektor w (drei Zahlen)',
    value: wText,
    onChange: (value) => {
      wText = value;
      preset.set('custom');
      draw();
    },
  });
  kit.controls.hint(
    'Zahlen mit Leerzeichen oder Semikolon trennen, Dezimalkomma ist erlaubt. Ziehen dreht das Bild. Gezeichnet werden Vektoren im Bereich −3 bis 3.',
  );

  const canvas = kit.canvas('space');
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

  const parsed = () => {
    const vectors: { index: number; vector: V3 }[] = [];
    const problems: string[] = [];
    texts.forEach((text, index) => {
      if (text.trim() === '') return;
      const vector = parseVector(text);
      if (vector) vectors.push({ index, vector });
      else problems.push(`v${index + 1}`);
    });
    return { vectors, problems };
  };

  const draw = () => {
    const palette = kit.palette();
    const { ctx, width, height } = kit.surface('space');
    ctx.clearRect(0, 0, width, height);
    const { vectors: entries, problems } = parsed();
    const list = entries.map((entry) => entry.vector);
    const w = parseVector(wText);

    let extent = 3;
    for (const v of [...list, ...(w ? [w] : [])])
      extent = Math.max(extent, Math.abs(v[0]), Math.abs(v[1]), Math.abs(v[2]));
    extent = Math.min(extent * 1.1, 12);
    const scale = (0.44 * Math.min(width, height)) / extent;
    const cx = width / 2;
    const cy = height / 2;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    const project = (v: readonly number[]) => {
      const x = v[0]!;
      const y = v[1]!;
      const z = v[2]!;
      const x1 = x * cosY - y * sinY;
      const y1 = x * sinY + y * cosY;
      return { x: cx + scale * x1, y: cy - scale * (z * cosP - y1 * sinP) };
    };

    const segment = (
      from: readonly number[],
      to: readonly number[],
      color: string,
      widthPx: number,
      dash: number[] = [],
    ) => {
      const p = project(from);
      const q = project(to);
      ctx.strokeStyle = color;
      ctx.lineWidth = widthPx;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    const arrow = (to: readonly number[], color: string, label: string) => {
      const origin = project([0, 0, 0]);
      const tip = project(to);
      segment([0, 0, 0], to, color, 3);
      const angle = Math.atan2(tip.y - origin.y, tip.x - origin.x);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.lineTo(tip.x - 11 * Math.cos(angle - 0.4), tip.y - 11 * Math.sin(angle - 0.4));
      ctx.lineTo(tip.x - 11 * Math.cos(angle + 0.4), tip.y - 11 * Math.sin(angle + 0.4));
      ctx.closePath();
      ctx.fill();
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(label, tip.x + 6, tip.y - 6);
    };

    for (const [axis, label] of [
      [[extent, 0, 0], 'x'],
      [[0, extent, 0], 'y'],
      [[0, 0, extent], 'z'],
    ] as const) {
      segment([0, 0, 0], axis, palette.axis, 1.2);
      const end = project(axis);
      ctx.fillStyle = palette.muted;
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, end.x + 8, end.y);
    }

    const dimension = list.length === 0 ? 0 : rank(list);
    const independentOnes: V3[] = [];
    for (const v of list)
      if (rank([...independentOnes, v]) > independentOnes.length) independentOnes.push(v);
    if (dimension === 2) {
      const [u, v] = independentOnes as [V3, V3];
      const k = extent;
      const corner = (a: number, b: number) => project(combine([u, v], [a, b]));
      const scaleFactor = k / Math.max(1, Math.hypot(...u), Math.hypot(...v));
      const s = scaleFactor;
      ctx.fillStyle = palette.a;
      ctx.globalAlpha = 0.14;
      ctx.beginPath();
      [corner(-s, -s), corner(s, -s), corner(s, s), corner(-s, s)].forEach((p, i) =>
        i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y),
      );
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = palette.a;
      ctx.lineWidth = 1;
      for (let step = -4; step <= 4; step += 1) {
        const t = (step / 4) * s;
        const a1 = corner(t, -s);
        const a2 = corner(t, s);
        const b1 = corner(-s, t);
        const b2 = corner(s, t);
        ctx.beginPath();
        ctx.moveTo(a1.x, a1.y);
        ctx.lineTo(a2.x, a2.y);
        ctx.moveTo(b1.x, b1.y);
        ctx.lineTo(b2.x, b2.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (dimension === 1) {
      const u = independentOnes[0]!;
      const factor = (extent * 1.5) / Math.max(1e-9, Math.hypot(...u));
      segment(combine([u], [-factor]), combine([u], [factor]), palette.a, 6, []);
      ctx.globalAlpha = 1;
    }

    entries.forEach((entry) =>
      arrow(entry.vector, COLORS[entry.index] ?? palette.text, `v${entry.index + 1}`),
    );
    if (w) {
      arrow(w, palette.text, 'w');
      const used = entries.map((entry) => entry.vector);
      const c = coordinates(used, w);
      if (c) {
        let base: V3 = [0, 0, 0];
        c.forEach((coefficient, i) => {
          const next = combine([base, used[i]!], [1, coefficient]);
          segment(base, next, COLORS[entries[i]!.index] ?? palette.text, 2, [6, 4]);
          base = next;
        });
      }
    }

    kit.setReadout(
      'rank',
      dimension === 0
        ? '0 (nur der Nullvektor)'
        : dimension === 1
          ? '1 (Gerade durch 0)'
          : dimension === 2
            ? '2 (Ebene durch 0)'
            : '3 (ganzer Raum)',
    );
    if (problems.length > 0) {
      kit.setReadout('independent', `Eingabe von ${problems.join(', ')} nicht lesbar`);
    } else if (list.length === 0) {
      kit.setReadout('independent', '–');
    } else {
      kit.setReadout('independent', rank(list) === list.length ? 'ja' : 'nein');
    }
    kit.setReadout(
      'basis',
      list.length === 3
        ? isBasis(list)
          ? 'ja'
          : 'nein'
        : list.length === 0
          ? '–'
          : `nein (${list.length} Vektoren)`,
    );
    const relation = list.length > 0 ? dependency(list) : null;
    kit.setReadout(
      'relation',
      relation
        ? relation
            .map((c, i) =>
              Math.abs(c) < 1e-9 ? '' : `${formatNumber(c, 2)}·v${entries[i]!.index + 1}`,
            )
            .filter(Boolean)
            .join(' + ')
            .replace(/\+ -/g, '− ') + ' = 0'
        : list.length > 0
          ? 'keine (unabhängig)'
          : '–',
    );
    const c = w && list.length > 0 ? coordinates(list, w) : null;
    kit.setReadout(
      'coordinates',
      !w
        ? 'w nicht lesbar'
        : c
          ? `(${c.map((x) => formatNumber(x, 3)).join('; ')}) zu den Vektoren`
          : list.length > 0 && rank(list) !== list.length
            ? 'nicht eindeutig (Vektoren abhängig)'
            : 'w liegt nicht in der linearen Hülle',
    );
    kit.setReadout(
      'det',
      list.length === 3 ? formatNumber(determinant3(list[0]!, list[1]!, list[2]!), 3) : '–',
    );
  };

  kit.render(draw);
}
