import type { CanvasSurface } from './canvas';
import { applyView } from './view';
import { viewOf } from './view-controls';

export interface ChartColors {
  grid: string;
  axis: string;
  text: string;
}

export interface ChartSeries<T> {
  color: string;
  value: (sample: T) => number;
  width?: number;
  dash?: number[];
}

export interface ChartOptions {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  xLabel: string;
  yLabel: string;
  /** Formats the labels on the y axis. */
  formatY?: (value: number) => string;
}

const MARGIN = { left: 54, right: 14, top: 12, bottom: 36 };

/** Rounds a range into about `count` round tick values, e.g. 0, 20, 40, 60. */
export function niceTicks(min: number, max: number, count = 5): number[] {
  const span = max - min;
  if (!(span > 0)) return [min];
  const rough = span / count;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const fraction = rough / magnitude;
  const factor = fraction > 7 ? 10 : fraction > 3 ? 5 : fraction > 1.5 ? 2 : 1;
  const step = factor * magnitude;
  const ticks: number[] = [];
  for (let value = Math.ceil(min / step) * step; value <= max + step * 1e-9; value += step) {
    ticks.push(Math.abs(value) < step * 1e-9 ? 0 : value);
  }
  return ticks;
}

/** A symmetric y range around zero that leaves some room above the largest magnitude. */
export function symmetricRange(largest: number, floor: number): [number, number] {
  const limit = Math.max(largest, floor) * 1.12;
  return [-limit, limit];
}

/** Draws axes, grid and the given series of `samples` as lines. All colors come from the caller. */
export function drawChart<T extends { time: number }>(
  surface: CanvasSurface,
  samples: readonly T[],
  series: readonly ChartSeries<T>[],
  options: ChartOptions,
  colors: ChartColors,
): void {
  const { ctx, width, height } = surface;
  options = { ...options, ...applyView(options, viewOf(ctx.canvas)) };
  ctx.clearRect(0, 0, width, height);

  const left = MARGIN.left;
  const top = MARGIN.top;
  const plotWidth = Math.max(10, width - MARGIN.left - MARGIN.right);
  const plotHeight = Math.max(10, height - MARGIN.top - MARGIN.bottom);
  const x = (value: number) =>
    left + ((value - options.xMin) / (options.xMax - options.xMin)) * plotWidth;
  const y = (value: number) =>
    top + plotHeight - ((value - options.yMin) / (options.yMax - options.yMin)) * plotHeight;
  const formatY = options.formatY ?? ((value: number) => String(Number(value.toPrecision(10))));

  ctx.font = '12px system-ui, sans-serif';
  ctx.lineWidth = 1;
  ctx.fillStyle = colors.text;
  ctx.strokeStyle = colors.grid;

  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const tick of niceTicks(options.yMin, options.yMax, 5)) {
    const position = Math.round(y(tick)) + 0.5;
    ctx.beginPath();
    ctx.moveTo(left, position);
    ctx.lineTo(left + plotWidth, position);
    ctx.stroke();
    ctx.fillText(formatY(tick), left - 6, position);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const tick of niceTicks(
    options.xMin,
    options.xMax,
    Math.max(3, Math.floor(plotWidth / 90)),
  )) {
    const position = Math.round(x(tick)) + 0.5;
    ctx.beginPath();
    ctx.moveTo(position, top);
    ctx.lineTo(position, top + plotHeight);
    ctx.stroke();
    ctx.fillText(String(Number(tick.toPrecision(10))), position, top + plotHeight + 6);
  }

  ctx.strokeStyle = colors.axis;
  ctx.beginPath();
  ctx.moveTo(left + 0.5, top);
  ctx.lineTo(left + 0.5, top + plotHeight + 0.5);
  ctx.lineTo(left + plotWidth, top + plotHeight + 0.5);
  ctx.stroke();
  if (options.yMin < 0 && options.yMax > 0) {
    const zero = Math.round(y(0)) + 0.5;
    ctx.beginPath();
    ctx.moveTo(left, zero);
    ctx.lineTo(left + plotWidth, zero);
    ctx.stroke();
  }

  ctx.fillStyle = colors.text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(options.xLabel, left + plotWidth / 2, height - 2);
  ctx.save();
  ctx.translate(13, top + plotHeight / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textBaseline = 'top';
  ctx.fillText(options.yLabel, 0, -5);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top - 2, plotWidth, plotHeight + 4);
  ctx.clip();
  ctx.lineJoin = 'round';
  for (const line of series) {
    ctx.strokeStyle = line.color;
    ctx.lineWidth = line.width ?? 2;
    ctx.setLineDash(line.dash ?? []);
    ctx.beginPath();
    let started = false;
    for (const sample of samples) {
      if (sample.time < options.xMin - 1) continue;
      const px = x(sample.time);
      const py = y(line.value(sample));
      if (started) ctx.lineTo(px, py);
      else {
        ctx.moveTo(px, py);
        started = true;
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}
