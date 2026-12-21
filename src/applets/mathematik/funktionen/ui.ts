import { ParseError, compile } from '../../../lib/expression';
import { formatNumber, mountKit } from '../../../lib/kit';
import { Plot } from '../../../lib/plot';
import { derivative, extrema, integrate, roots, type Fn } from './analysis';

const DEFAULTS = ['x^3 - 3x', 'sin(x)', ''];
const NAMES = ['f', 'g', 'h'];
const DEFAULT_VIEW = { xMin: -6, xMax: 6, yMin: -5, yMax: 5 };

export function mountPlotter(root: HTMLElement): void {
  const kit = mountKit(root, [
    { id: 'value', label: 'Wert f(x₀)' },
    { id: 'slope', label: 'Steigung f′(x₀)' },
    { id: 'roots', label: 'Nullstellen im Bild' },
    { id: 'extrema', label: 'Extrema im Bild' },
    { id: 'integral', label: 'Integral von f' },
  ]);

  const view = { ...DEFAULT_VIEW };
  const params = { a: 1, b: 1, c: 1 };
  const sources = [...DEFAULTS];
  const functions: (Fn | null)[] = [null, null, null];
  let x0 = 1;
  let lower = 0;
  let upper = 2;
  let showTangent = true;
  let showIntegral = false;
  const fields: ReturnType<typeof kit.controls.text>[] = [];

  const rebuild = (index: number) => {
    const source = sources[index] ?? '';
    const field = fields[index];
    if (source.trim() === '') {
      functions[index] = null;
      field?.error(null);
      return;
    }
    try {
      functions[index] = compile(source, params);
      field?.error(null);
    } catch (error) {
      functions[index] = null;
      field?.error(error instanceof ParseError ? error.message : 'Ungültiger Ausdruck');
    }
  };

  NAMES.forEach((name, index) => {
    fields.push(
      kit.controls.text({
        id: name,
        label: `${name}(x) =`,
        value: sources[index] ?? '',
        placeholder: index === 0 ? 'z. B. a*x^2 + b' : 'leer lassen zum Ausblenden',
        onChange: (value) => {
          sources[index] = value;
          rebuild(index);
          draw();
        },
      }),
    );
  });
  (['a', 'b', 'c'] as const).forEach((name) => {
    kit.controls.slider({
      id: `param-${name}`,
      label: `Parameter ${name}`,
      unit: '',
      min: -5,
      max: 5,
      step: 0.1,
      value: params[name],
      onChange: (value) => {
        params[name] = value;
        NAMES.forEach((_, index) => rebuild(index));
        draw();
      },
    });
  });
  kit.controls.slider({
    id: 'x0',
    label: 'Stelle x₀ (Tangente)',
    unit: '',
    min: -10,
    max: 10,
    step: 0.05,
    value: x0,
    onChange: (value) => {
      x0 = value;
      draw();
    },
  });
  kit.controls.slider({
    id: 'lower',
    label: 'Untere Grenze a',
    unit: '',
    min: -10,
    max: 10,
    step: 0.1,
    value: lower,
    onChange: (value) => {
      lower = value;
      draw();
    },
  });
  kit.controls.slider({
    id: 'upper',
    label: 'Obere Grenze b',
    unit: '',
    min: -10,
    max: 10,
    step: 0.1,
    value: upper,
    onChange: (value) => {
      upper = value;
      draw();
    },
  });
  kit.controls.checkbox('Tangente an f zeigen', showTangent, (value) => {
    showTangent = value;
    draw();
  });
  kit.controls.checkbox('Fläche unter f zeigen', showIntegral, (value) => {
    showIntegral = value;
    draw();
  });
  kit.controls.buttons([
    {
      label: 'Ansicht zurücksetzen',
      onClick: () => {
        Object.assign(view, DEFAULT_VIEW);
        draw();
      },
    },
  ]);
  kit.controls.hint(
    'Ziehen verschiebt das Bild, das Mausrad oder zwei Finger zoomen. Erlaubt sind + − * / ^, Klammern, die Funktionen sin, cos, tan, asin, acos, atan, sinh, cosh, tanh, exp, ln, log, sqrt, abs, floor, ceil, sign sowie pi, e und die Parameter a, b, c.',
  );

  const canvas = kit.canvas('plot');
  canvas.style.touchAction = 'none';
  canvas.dataset.ownView = '';
  const pointers = new Map<number, { x: number; y: number }>();
  let lastPinch = 0;
  const toData = (clientX: number, clientY: number) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: view.xMin + ((clientX - rect.left) / rect.width) * (view.xMax - view.xMin),
      y: view.yMax - ((clientY - rect.top) / rect.height) * (view.yMax - view.yMin),
    };
  };
  const zoom = (factor: number, centerX: number, centerY: number) => {
    const clamp = (value: number) => Math.min(1e6, Math.max(1e-6, value));
    const width = clamp((view.xMax - view.xMin) * factor);
    const height = clamp((view.yMax - view.yMin) * factor);
    const fx = (centerX - view.xMin) / (view.xMax - view.xMin);
    const fy = (centerY - view.yMin) / (view.yMax - view.yMin);
    view.xMin = centerX - fx * width;
    view.xMax = view.xMin + width;
    view.yMin = centerY - fy * height;
    view.yMax = view.yMin + height;
  };
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    const point = toData(event.clientX, event.clientY);
    zoom(event.deltaY > 0 ? 1.12 : 1 / 1.12, point.x, point.y);
    draw();
  });
  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    lastPinch = 0;
  });
  canvas.addEventListener('pointermove', (event) => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const rect = canvas.getBoundingClientRect();
    if (pointers.size === 2) {
      const [first, second] = [...pointers.values()] as [
        { x: number; y: number },
        { x: number; y: number },
      ];
      const distance = Math.hypot(first.x - second.x, first.y - second.y);
      if (lastPinch > 0) {
        const center = toData((first.x + second.x) / 2, (first.y + second.y) / 2);
        zoom(lastPinch / distance, center.x, center.y);
        draw();
      }
      lastPinch = distance;
      return;
    }
    const dx = ((event.clientX - previous.x) / rect.width) * (view.xMax - view.xMin);
    const dy = ((event.clientY - previous.y) / rect.height) * (view.yMax - view.yMin);
    view.xMin -= dx;
    view.xMax -= dx;
    view.yMin += dy;
    view.yMax += dy;
    draw();
  });
  const release = (event: PointerEvent) => {
    pointers.delete(event.pointerId);
    lastPinch = 0;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  const draw = () => {
    const palette = kit.palette();
    const colors = [palette.a, palette.b, palette.c];
    const surface = kit.surface('plot');
    const plot = new Plot(surface, view, palette, {
      x: 'x',
      y: 'y',
      formatX: (value) => formatNumber(value, Math.abs(value) < 10 && value % 1 !== 0 ? 1 : 0),
      formatY: (value) => formatNumber(value, Math.abs(value) < 10 && value % 1 !== 0 ? 1 : 0),
    });
    const height = view.yMax - view.yMin;

    const first = functions[0];
    if (showIntegral && first) {
      const from = Math.min(lower, upper);
      const to = Math.max(lower, upper);
      plot.clipped((ctx) => {
        ctx.fillStyle = palette.a;
        ctx.globalAlpha = 0.2;
        ctx.beginPath();
        ctx.moveTo(plot.x(from), plot.y(0));
        const steps = 200;
        for (let i = 0; i <= steps; i += 1) {
          const x = from + ((to - from) * i) / steps;
          const y = first(x);
          ctx.lineTo(plot.x(x), plot.y(Number.isFinite(y) ? y : 0));
        }
        ctx.lineTo(plot.x(to), plot.y(0));
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      });
    }

    functions.forEach((fn, index) => {
      if (!fn) return;
      plot.clipped((ctx) => {
        ctx.strokeStyle = colors[index] ?? palette.a;
        ctx.lineWidth = 2.4;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        const samples = Math.max(400, Math.round(plot.width));
        let previousY = NaN;
        let drawing = false;
        for (let i = 0; i <= samples; i += 1) {
          const x = view.xMin + ((view.xMax - view.xMin) * i) / samples;
          const y = fn(x);
          if (!Number.isFinite(y) || (drawing && Math.abs(y - previousY) > 2 * height)) {
            drawing = false;
            previousY = NaN;
            continue;
          }
          if (drawing) ctx.lineTo(plot.x(x), plot.y(y));
          else ctx.moveTo(plot.x(x), plot.y(y));
          drawing = true;
          previousY = y;
        }
        ctx.stroke();
      });
      plot.text(
        NAMES[index] ?? '',
        view.xMin + (view.xMax - view.xMin) * 0.02,
        view.yMax - height * (0.06 + 0.06 * index),
        colors[index],
        'left',
      );
    });

    if (first) {
      const y0 = first(x0);
      if (Number.isFinite(y0)) {
        plot.dot(x0, y0, palette.d, 5);
        if (showTangent) {
          const slope = derivative(first, x0);
          if (Number.isFinite(slope)) {
            plot.line(
              [
                [view.xMin, y0 + slope * (view.xMin - x0)],
                [view.xMax, y0 + slope * (view.xMax - x0)],
              ],
              palette.d,
              1.6,
              [6, 4],
            );
          }
        }
      }
      const rootList = roots(first, view.xMin, view.xMax);
      for (const r of rootList) plot.dot(r, 0, palette.text, 3.5);
      const peaks = extrema(first, view.xMin, view.xMax);
      for (const p of peaks) plot.dot(p.x, p.y, palette.c, 4);
      kit.setReadout('value', Number.isFinite(y0) ? formatNumber(y0, 4) : 'nicht definiert');
      const slope = derivative(first, x0);
      kit.setReadout('slope', Number.isFinite(slope) ? formatNumber(slope, 4) : 'nicht definiert');
      kit.setReadout(
        'roots',
        rootList.length === 0
          ? 'keine gefunden'
          : rootList
              .slice(0, 6)
              .map((r) => formatNumber(r, 4))
              .join(', ') + (rootList.length > 6 ? ' …' : ''),
      );
      kit.setReadout(
        'extrema',
        peaks.length === 0
          ? 'keine gefunden'
          : peaks
              .slice(0, 4)
              .map((p) => `${p.kind} bei ${formatNumber(p.x, 3)}`)
              .join('; '),
      );
      const area = integrate(first, lower, upper);
      kit.setReadout(
        'integral',
        Number.isFinite(area)
          ? `${formatNumber(area, 5)} (von ${formatNumber(lower, 1)} bis ${formatNumber(upper, 1)})`
          : 'nicht definiert',
      );
    } else {
      for (const id of ['value', 'slope', 'roots', 'extrema', 'integral']) kit.setReadout(id, '–');
    }
  };

  NAMES.forEach((_, index) => rebuild(index));
  kit.render(draw);
}
