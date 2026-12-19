import { formatNumber, mountKit } from '../../../lib/kit';
import {
  ParseError,
  abs,
  arg,
  compileComplex,
  cx,
  domainColor,
  isFinite2,
  type Cx,
} from './complex';

const PRESETS = [
  { value: 'z^2', label: 'f(z) = z²' },
  { value: 'z^3', label: 'f(z) = z³' },
  { value: '1/z', label: 'f(z) = 1/z (Inversion)' },
  { value: 'exp(z)', label: 'f(z) = e^z' },
  { value: 'sin(z)', label: 'f(z) = sin z' },
  { value: '(z^2-1)/(z^2+1)', label: 'f(z) = (z²−1)/(z²+1)' },
  { value: 'z+1/z', label: 'f(z) = z + 1/z (Joukowski)' },
  { value: 'sqrt(z)', label: 'f(z) = √z (Hauptzweig)' },
  { value: 'ln(z)', label: 'f(z) = ln z (Hauptzweig)' },
  { value: 'conj(z)', label: 'f(z) = z̄ (nicht holomorph)' },
  { value: 'custom', label: 'Eigene Funktion' },
];

export function mountComplexFunctions(root: HTMLElement): void {
  const kit = mountKit(root, [
    { id: 'z0', label: 'Testpunkt z₀' },
    { id: 'w0', label: 'f(z₀)' },
    { id: 'modulus', label: 'Betrag |f(z₀)|' },
    { id: 'angle', label: 'Argument arg f(z₀)' },
  ]);

  let source = 'z^2';
  let f = compileComplex(source);
  let extent = 3;
  let z0 = cx(0.8, 0.6);
  let showCircle = true;
  let showGrid = true;

  const preset = kit.controls.select({
    id: 'preset',
    label: 'Funktion',
    options: PRESETS,
    value: 'z^2',
    onChange: (value) => {
      if (value === 'custom') {
        apply(customField.get());
      } else {
        customField.set(value);
        apply(value);
      }
    },
  });
  const customField = kit.controls.text({
    id: 'custom',
    label: 'Ausdruck in z',
    value: 'z^2',
    placeholder: 'z. B. (z-1)/(z+1)',
    onChange: (value) => {
      preset.set('custom');
      apply(value);
    },
  });
  kit.controls.slider({
    id: 'extent',
    label: 'Ausschnitt (Halbbreite)',
    unit: '',
    min: 1,
    max: 8,
    step: 0.5,
    value: extent,
    onChange: (value) => {
      extent = value;
      draw();
    },
  });
  kit.controls.slider({
    id: 're',
    label: 'Realteil von z₀',
    unit: '',
    min: -3,
    max: 3,
    step: 0.05,
    value: z0.re,
    onChange: (value) => {
      z0 = cx(value, z0.im);
      draw();
    },
  });
  kit.controls.slider({
    id: 'im',
    label: 'Imaginärteil von z₀',
    unit: '',
    min: -3,
    max: 3,
    step: 0.05,
    value: z0.im,
    onChange: (value) => {
      z0 = cx(z0.re, value);
      draw();
    },
  });
  kit.controls.checkbox('Gitter und Bild des Gitters zeigen', showGrid, (value) => {
    showGrid = value;
    draw();
  });
  kit.controls.checkbox('Einheitskreis zeigen', showCircle, (value) => {
    showCircle = value;
    draw();
  });
  kit.controls.hint(
    'Erlaubt sind z, i, pi, e, + − * / ^, Klammern und die Funktionen exp, ln, sqrt, sin, cos, tan, sinh, cosh, tanh, abs, re, im, conj, arg.',
  );

  const apply = (text: string) => {
    try {
      f = compileComplex(text);
      source = text;
      customField.error(null);
    } catch (error) {
      customField.error(error instanceof ParseError ? error.message : 'Ungültiger Ausdruck');
      return;
    }
    draw();
  };

  const offscreen = document.createElement('canvas');

  const drawDomain = () => {
    const { ctx, width, height } = kit.surface('domain');
    ctx.clearRect(0, 0, width, height);
    const scale = 2;
    offscreen.width = Math.max(2, Math.floor(width / scale));
    offscreen.height = Math.max(2, Math.floor(height / scale));
    const image = new ImageData(offscreen.width, offscreen.height);
    const halfHeight = extent * (offscreen.height / offscreen.width);
    for (let py = 0; py < offscreen.height; py += 1) {
      const y = halfHeight - ((py + 0.5) / offscreen.height) * 2 * halfHeight;
      for (let px = 0; px < offscreen.width; px += 1) {
        const x = -extent + ((px + 0.5) / offscreen.width) * 2 * extent;
        const [r, g, b] = domainColor(f(cx(x, y)));
        const index = 4 * (py * offscreen.width + px);
        image.data[index] = r;
        image.data[index + 1] = g;
        image.data[index + 2] = b;
        image.data[index + 3] = 255;
      }
    }
    offscreen.getContext('2d')?.putImageData(image, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(offscreen, 0, 0, width, height);

    const mapX = (x: number) => ((x + extent) / (2 * extent)) * width;
    const mapY = (y: number) => ((halfHeight - y) / (2 * halfHeight)) * height;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, mapY(0));
    ctx.lineTo(width, mapY(0));
    ctx.moveTo(mapX(0), 0);
    ctx.lineTo(mapX(0), height);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mapX(z0.re), mapY(z0.im), 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(
      'Farbton = Argument von f(z), Helligkeitsstufen = Betrag in Zweierpotenzen',
      8,
      height - 8,
    );
  };

  const traceGrid = (
    ctx: CanvasRenderingContext2D,
    map: (point: Cx) => { x: number; y: number } | null,
    points: readonly Cx[],
    color: string,
  ) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    let drawing = false;
    let last: { x: number; y: number } | null = null;
    for (const point of points) {
      const p = map(point);
      if (!p) {
        drawing = false;
        continue;
      }
      if (drawing && last && Math.hypot(p.x - last.x, p.y - last.y) > 120) drawing = false;
      if (drawing) ctx.lineTo(p.x, p.y);
      else ctx.moveTo(p.x, p.y);
      drawing = true;
      last = p;
    }
    ctx.stroke();
  };

  const drawMapping = () => {
    const palette = kit.palette();
    const { ctx, width, height } = kit.surface('mapping');
    ctx.clearRect(0, 0, width, height);
    const panelWidth = width / 2 - 6;
    const size = Math.min(panelWidth, height) - 16;
    const outRange = extent * 2.5;

    const panel = (index: number, range: number, label: string, transform: (z: Cx) => Cx) => {
      const left = index * (panelWidth + 12) + (panelWidth - size) / 2;
      const top = (height - size) / 2;
      const map = (point: Cx) => {
        if (!isFinite2(point) || Math.abs(point.re) > range * 4 || Math.abs(point.im) > range * 4)
          return null;
        return {
          x: left + ((point.re + range) / (2 * range)) * size,
          y: top + ((range - point.im) / (2 * range)) * size,
        };
      };
      ctx.fillStyle = palette.surface;
      ctx.strokeStyle = palette.axis;
      ctx.lineWidth = 1;
      ctx.fillRect(left, top, size, size);
      ctx.strokeRect(left, top, size, size);
      ctx.save();
      ctx.beginPath();
      ctx.rect(left, top, size, size);
      ctx.clip();
      const zero = map(cx(0, 0));
      if (zero) {
        ctx.strokeStyle = palette.grid;
        ctx.beginPath();
        ctx.moveTo(left, zero.y);
        ctx.lineTo(left + size, zero.y);
        ctx.moveTo(zero.x, top);
        ctx.lineTo(zero.x, top + size);
        ctx.stroke();
      }
      if (showGrid) {
        const lines = Math.round(extent * 2);
        for (let k = -lines; k <= lines; k += 1) {
          const t = k / 2;
          if (Math.abs(t) > extent) continue;
          const vertical: Cx[] = [];
          const horizontal: Cx[] = [];
          for (let i = 0; i <= 160; i += 1) {
            const s = -extent + (2 * extent * i) / 160;
            vertical.push(transform(cx(t, s)));
            horizontal.push(transform(cx(s, t)));
          }
          traceGrid(ctx, map, vertical, '#2563eb');
          traceGrid(ctx, map, horizontal, '#dc2626');
        }
      }
      if (showCircle) {
        const circle: Cx[] = [];
        for (let i = 0; i <= 200; i += 1) {
          const angle = (2 * Math.PI * i) / 200;
          circle.push(transform(cx(Math.cos(angle), Math.sin(angle))));
        }
        traceGrid(ctx, map, circle, '#16a34a');
      }
      const dot = map(transform(z0));
      ctx.restore();
      if (dot) {
        ctx.fillStyle = palette.text;
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = palette.muted;
      ctx.font = '12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, left + size / 2, top + size + 12);
    };

    panel(0, extent, 'z-Ebene', (z) => z);
    panel(1, outRange, 'w-Ebene, w = f(z)', f);
  };

  const draw = () => {
    drawDomain();
    drawMapping();
    const w = f(z0);
    kit.setReadout(
      'z0',
      `${formatNumber(z0.re, 2)} ${z0.im < 0 ? '−' : '+'} ${formatNumber(Math.abs(z0.im), 2)} i`,
    );
    if (isFinite2(w)) {
      kit.setReadout(
        'w0',
        `${formatNumber(w.re, 3)} ${w.im < 0 ? '−' : '+'} ${formatNumber(Math.abs(w.im), 3)} i`,
      );
      kit.setReadout('modulus', formatNumber(abs(w), 3));
      kit.setReadout('angle', `${formatNumber((arg(w) * 180) / Math.PI, 1)}°`);
    } else {
      for (const id of ['w0', 'modulus', 'angle']) kit.setReadout(id, 'nicht definiert');
    }
  };

  kit.render(draw);
}
