import type { CanvasSurface } from './canvas';
import { niceTicks } from './chart';
import type { Palette } from './kit';
import { applyView } from './view';
import { viewOf } from './view-controls';

export interface PlotRange {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export interface PlotLabels {
  x: string;
  y: string;
  formatX?: (value: number) => string;
  formatY?: (value: number) => string;
}

const MARGIN = { left: 56, right: 14, top: 12, bottom: 38 };

/** A simple x-y plot area with axes, grid and drawing helpers in data coordinates. */
export class Plot {
  readonly left = MARGIN.left;
  readonly top = MARGIN.top;
  readonly width: number;
  readonly height: number;
  readonly range: PlotRange;

  constructor(
    readonly surface: CanvasSurface,
    range: PlotRange,
    readonly palette: Palette,
    labels?: PlotLabels,
  ) {
    this.range = applyView(range, viewOf(surface.ctx.canvas));
    this.width = Math.max(10, surface.width - MARGIN.left - MARGIN.right);
    this.height = Math.max(10, surface.height - MARGIN.top - MARGIN.bottom);
    surface.ctx.clearRect(0, 0, surface.width, surface.height);
    if (labels) this.axes(labels);
  }

  x = (value: number) =>
    this.left + ((value - this.range.xMin) / (this.range.xMax - this.range.xMin)) * this.width;
  y = (value: number) =>
    this.top +
    this.height -
    ((value - this.range.yMin) / (this.range.yMax - this.range.yMin)) * this.height;

  private axes(labels: PlotLabels): void {
    const { ctx } = this.surface;
    const { range, palette } = this;
    const plain = (value: number) => String(Number(value.toPrecision(10)));
    const formatX = labels.formatX ?? plain;
    const formatY = labels.formatY ?? plain;
    let previous = '';
    const label = (text: string, x: number, y: number) => {
      if (text !== previous) ctx.fillText(text, x, y);
      previous = text;
    };
    ctx.font = '12px system-ui, sans-serif';
    ctx.lineWidth = 1;
    ctx.fillStyle = palette.muted;
    ctx.strokeStyle = palette.grid;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const tick of niceTicks(range.yMin, range.yMax, 5)) {
      const position = Math.round(this.y(tick)) + 0.5;
      ctx.beginPath();
      ctx.moveTo(this.left, position);
      ctx.lineTo(this.left + this.width, position);
      ctx.stroke();
      label(formatY(tick), this.left - 6, position);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const tick of niceTicks(
      range.xMin,
      range.xMax,
      Math.max(3, Math.floor(this.width / 90)),
    )) {
      const position = Math.round(this.x(tick)) + 0.5;
      ctx.beginPath();
      ctx.moveTo(position, this.top);
      ctx.lineTo(position, this.top + this.height);
      ctx.stroke();
      label(formatX(tick), position, this.top + this.height + 6);
    }
    ctx.strokeStyle = palette.axis;
    ctx.beginPath();
    ctx.moveTo(this.left + 0.5, this.top);
    ctx.lineTo(this.left + 0.5, this.top + this.height + 0.5);
    ctx.lineTo(this.left + this.width, this.top + this.height + 0.5);
    ctx.stroke();
    if (range.yMin < 0 && range.yMax > 0) {
      const zero = Math.round(this.y(0)) + 0.5;
      ctx.beginPath();
      ctx.moveTo(this.left, zero);
      ctx.lineTo(this.left + this.width, zero);
      ctx.stroke();
    }
    ctx.fillStyle = palette.muted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(labels.x, this.left + this.width / 2, this.surface.height - 2);
    ctx.save();
    ctx.translate(13, this.top + this.height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textBaseline = 'top';
    ctx.fillText(labels.y, 0, -5);
    ctx.restore();
  }

  /** Runs `draw` with drawing clipped to the plot area. */
  clipped(draw: (ctx: CanvasRenderingContext2D) => void): void {
    const { ctx } = this.surface;
    ctx.save();
    ctx.beginPath();
    ctx.rect(this.left, this.top - 2, this.width, this.height + 4);
    ctx.clip();
    draw(ctx);
    ctx.restore();
  }

  line(
    points: readonly (readonly [number, number])[],
    color: string,
    width = 2,
    dash: number[] = [],
  ) {
    this.clipped((ctx) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineJoin = 'round';
      ctx.setLineDash(dash);
      ctx.beginPath();
      let started = false;
      for (const [px, py] of points) {
        if (!Number.isFinite(px) || !Number.isFinite(py)) {
          started = false;
          continue;
        }
        if (started) ctx.lineTo(this.x(px), this.y(py));
        else ctx.moveTo(this.x(px), this.y(py));
        started = true;
      }
      ctx.stroke();
    });
  }

  /** Samples `f` over the x range and draws it. Gaps appear where `f` is not finite. */
  curve(f: (x: number) => number, color: string, width = 2, dash: number[] = [], samples = 400) {
    const points: [number, number][] = [];
    for (let i = 0; i <= samples; i += 1) {
      const x = this.range.xMin + ((this.range.xMax - this.range.xMin) * i) / samples;
      points.push([x, f(x)]);
    }
    this.line(points, color, width, dash);
  }

  dot(px: number, py: number, color: string, radius = 5) {
    const { ctx } = this.surface;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(this.x(px), this.y(py), radius, 0, Math.PI * 2);
    ctx.fill();
  }

  text(
    text: string,
    px: number,
    py: number,
    color = this.palette.text,
    align: CanvasTextAlign = 'left',
  ) {
    const { ctx } = this.surface;
    ctx.fillStyle = color;
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, this.x(px), this.y(py));
  }
}
