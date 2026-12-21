import type { CanvasSurface } from '../../../lib/canvas';
import { formatNumber } from '../../../lib/format';
import { axisDirection, eulerMatrix } from './physics';

export interface TopColors {
  axis: string;
  disc: string;
  spoke: string;
  trace: string;
  guide: string;
  text: string;
}

export interface TopDrawing {
  theta: number;
  phi: number;
  psi: number;
  /** Abstand des Schwerpunkts vom Unterstützungspunkt in m. */
  lever: number;
  /** Radius der Scheibe in m. */
  radius: number;
  /** Größte wählbare Ausdehnung in m, legt den Maßstab fest. */
  maxExtent: number;
  /** Blickwinkel über der Waagerechten in rad. */
  elevation: number;
  /** Drehung des Blicks um die Senkrechte in rad. */
  azimuth: number;
  trace: readonly [number, number, number][];
}

type Vec = readonly [number, number, number];

/** Schräge Parallelprojektion: x nach rechts, z nach oben, Tiefe über die Blickhöhe. */
function projector(view: TopDrawing, surface: CanvasSurface) {
  const scale = (0.46 * Math.min(surface.width, surface.height)) / view.maxExtent;
  const cx = surface.width / 2;
  const cy = surface.height * 0.62;
  const cosA = Math.cos(view.azimuth);
  const sinA = Math.sin(view.azimuth);
  const cosE = Math.cos(view.elevation);
  const sinE = Math.sin(view.elevation);
  return ([x, y, z]: Vec) => {
    const right = x * cosA - y * sinA;
    const depth = x * sinA + y * cosA;
    return { x: cx + scale * right, y: cy - scale * (z * cosE + depth * sinE) };
  };
}

/** Zeichnet Boden, Senkrechte, Figurenachse, Scheibe mit Speiche und die Spur der Achsenspitze. */
export function drawTop(surface: CanvasSurface, view: TopDrawing, colors: TopColors): void {
  const { ctx, width, height } = surface;
  ctx.clearRect(0, 0, width, height);
  const project = projector(view, surface);
  const reach = view.lever + view.radius;
  const tip = (direction: Vec, length: number): Vec => [
    direction[0] * length,
    direction[1] * length,
    direction[2] * length,
  ];

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.strokeStyle = colors.guide;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= 48; i += 1) {
    const t = (i / 48) * Math.PI * 2;
    const p = project([view.maxExtent * Math.cos(t), view.maxExtent * Math.sin(t), 0]);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();

  ctx.setLineDash([5, 5]);
  ctx.lineWidth = 1.5;
  const top = project([0, 0, view.maxExtent]);
  const pivot = project([0, 0, 0]);
  ctx.beginPath();
  ctx.moveTo(pivot.x, pivot.y);
  ctx.lineTo(top.x, top.y);
  ctx.stroke();
  ctx.setLineDash([]);

  if (view.trace.length > 1) {
    ctx.strokeStyle = colors.trace;
    ctx.lineWidth = 2;
    ctx.beginPath();
    view.trace.forEach((direction, index) => {
      const p = project(tip(direction, reach * 1.15));
      if (index === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
  }

  const direction = axisDirection(view.theta, view.phi);
  const matrix = eulerMatrix(view.theta, view.phi, view.psi);
  const u: Vec = [matrix[0]![0]!, matrix[1]![0]!, matrix[2]![0]!];
  const v: Vec = [matrix[0]![1]!, matrix[1]![1]!, matrix[2]![1]!];
  const center = tip(direction, view.lever);
  const around = (angle: number): Vec => [
    center[0] + view.radius * (u[0] * Math.cos(angle) + v[0] * Math.sin(angle)),
    center[1] + view.radius * (u[1] * Math.cos(angle) + v[1] * Math.sin(angle)),
    center[2] + view.radius * (u[2] * Math.cos(angle) + v[2] * Math.sin(angle)),
  ];

  ctx.strokeStyle = colors.axis;
  ctx.lineWidth = 3;
  const end = project(tip(direction, reach * 1.15));
  ctx.beginPath();
  ctx.moveTo(pivot.x, pivot.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i <= 64; i += 1) {
    const p = project(around((i / 64) * Math.PI * 2));
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = colors.disc;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = colors.disc;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.strokeStyle = colors.spoke;
  ctx.lineWidth = 2;
  const c = project(center);
  for (const offset of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
    const p = project(around(offset));
    ctx.beginPath();
    ctx.moveTo(c.x, c.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }

  ctx.fillStyle = colors.axis;
  ctx.beginPath();
  ctx.arc(pivot.x, pivot.y, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = colors.text;
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`θ = ${formatNumber((view.theta * 180) / Math.PI, 1)}°`, 10, 8);
}
