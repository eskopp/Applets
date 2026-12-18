import type { CanvasSurface } from '../../../lib/canvas';
import { formatNumber } from '../../../lib/format';

export interface PendulumColors {
  rod: string;
  bob: string;
  ghost: string;
  guide: string;
  text: string;
  accent: string;
}

export interface PendulumDrawing {
  /** Angle of the nonlinear pendulum in rad, for the geometry. */
  theta: number;
  /** The same angle in degrees, for the label. */
  thetaDegrees: number;
  /** Angle of the small-angle approximation in rad. */
  linearTheta: number;
  showLinear: boolean;
  /** Rod length in m. */
  length: number;
  /** Largest selectable rod length in m, sets the drawing scale. */
  maxLength: number;
  /** Mass in kg, sets the size of the bob. */
  mass: number;
}

/** Draws the pendulum, the vertical guide, the angle arc and, if wished, the small-angle ghost. */
export function drawPendulum(
  surface: CanvasSurface,
  view: PendulumDrawing,
  colors: PendulumColors,
): void {
  const { ctx, width, height } = surface;
  ctx.clearRect(0, 0, width, height);

  const pivotX = width / 2;
  const pivotY = Math.max(16, height * 0.1);
  const available = Math.min(height - pivotY - 24, width / 2 - 28);
  const rod = Math.max(40, available * (0.25 + 0.75 * Math.sqrt(view.length / view.maxLength)));
  const radius = 8 + 4 * Math.cbrt(view.mass);

  ctx.lineCap = 'round';
  ctx.strokeStyle = colors.guide;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(pivotX, pivotY);
  ctx.lineTo(pivotX, pivotY + rod + radius + 6);
  ctx.stroke();
  ctx.setLineDash([]);

  const arcRadius = Math.min(rod * 0.42, 70);
  ctx.strokeStyle = colors.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(pivotX, pivotY, arcRadius, Math.PI / 2, Math.PI / 2 - view.theta, view.theta > 0);
  ctx.stroke();

  const point = (theta: number) => ({
    x: pivotX + rod * Math.sin(theta),
    y: pivotY + rod * Math.cos(theta),
  });

  if (view.showLinear) {
    const ghost = point(view.linearTheta);
    ctx.strokeStyle = colors.ghost;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(ghost.x, ghost.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(ghost.x, ghost.y, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  const bob = point(view.theta);
  ctx.strokeStyle = colors.rod;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pivotX, pivotY);
  ctx.lineTo(bob.x, bob.y);
  ctx.stroke();

  ctx.fillStyle = colors.bob;
  ctx.beginPath();
  ctx.arc(bob.x, bob.y, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = colors.rod;
  ctx.fillRect(pivotX - 34, pivotY - 8, 68, 4);
  ctx.beginPath();
  ctx.arc(pivotX, pivotY, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = colors.text;
  ctx.font = '13px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  const label = `θ = ${formatNumber(view.thetaDegrees, 1)}°`;
  const labelSide = view.theta >= 0 ? 1 : -1;
  ctx.textAlign = labelSide > 0 ? 'left' : 'right';
  ctx.fillText(label, pivotX + labelSide * (arcRadius + 10), pivotY + arcRadius * 0.55);
}
