/**
 * Schwerer symmetrischer Kreisel (Lagrange-Kreisel) in einem Punkt unterstützt, ohne Reibung.
 *
 * theta ist der Winkel der Figurenachse zur aufwärts gerichteten Vertikalen, phi der Präzessionswinkel
 * um die Vertikale und psi die Eigendrehung. I1 ist das Trägheitsmoment um eine Querachse durch den
 * Unterstützungspunkt, I3 das um die Figurenachse, m g l die Gewichtskraft mal der Abstand des
 * Schwerpunkts vom Unterstützungspunkt. Nichts in dieser Datei greift auf das DOM zu.
 */

import { rk4Step } from '../../../lib/ode';

export interface Top {
  /** Trägheitsmoment um eine Querachse durch den Unterstützungspunkt in kg m². */
  i1: number;
  /** Trägheitsmoment um die Figurenachse in kg m². */
  i3: number;
  /** Masse in kg. */
  mass: number;
  /** Abstand des Schwerpunkts vom Unterstützungspunkt in m. */
  lever: number;
  /** Erdbeschleunigung in m/s². */
  gravity: number;
}

export interface TopState {
  theta: number;
  thetaDot: number;
  phi: number;
  psi: number;
}

/** Drehmoment-Konstante m g l in J. */
export const mgl = (top: Top): number => top.mass * top.gravity * top.lever;

/** Kreisel als homogene dünne Scheibe vom Radius R im Abstand l vom Unterstützungspunkt. */
export function discTop(mass: number, radius: number, lever: number, gravity: number): Top {
  return {
    i1: 0.25 * mass * radius ** 2 + mass * lever ** 2,
    i3: 0.5 * mass * radius ** 2,
    mass,
    lever,
    gravity,
  };
}

/** Einfache Näherung der Präzession, omega_P = m g l / (I3 omega3), gültig für schnelle Eigendrehung. */
export function simplePrecessionRate(top: Top, omega3: number): number {
  return mgl(top) / (top.i3 * omega3);
}

/**
 * Winkelgeschwindigkeiten gleichmäßiger Präzession bei festem Winkel theta: die Wurzeln von
 * I1 cos(theta) x² − I3 omega3 x + m g l = 0, aufsteigend sortiert. Leere Liste, wenn es keine
 * reelle Lösung gibt.
 */
export function steadyPrecessionRates(top: Top, omega3: number, theta: number): number[] {
  const a = top.i1 * Math.cos(theta);
  const b = -top.i3 * omega3;
  const c = mgl(top);
  if (Math.abs(a) < 1e-12) return b === 0 ? [] : [-c / b];
  const discriminant = b * b - 4 * a * c;
  if (discriminant < 0) return [];
  const root = Math.sqrt(discriminant);
  return [(-b - root) / (2 * a), (-b + root) / (2 * a)].sort((x, y) => x - y);
}

/** Die langsame Präzession ist die Wurzel mit dem kleineren Betrag. */
export function slowPrecessionRate(top: Top, omega3: number, theta: number): number | null {
  const roots = steadyPrecessionRates(top, omega3, theta);
  if (roots.length === 0) return null;
  return roots.reduce((best, root) => (Math.abs(root) < Math.abs(best) ? root : best));
}

const POLE = 1e-4;

/** Die erhaltenen Impulse p_psi = I3 omega3 und p_phi aus den Anfangswerten. */
export function momenta(top: Top, omega3: number, theta0: number, phiDot0: number) {
  const pPsi = top.i3 * omega3;
  const pPhi = top.i1 * phiDot0 * Math.sin(theta0) ** 2 + pPsi * Math.cos(theta0);
  return { pPsi, pPhi };
}

function phiDotAt(top: Top, pPhi: number, pPsi: number, theta: number): number {
  const sin = Math.sin(theta);
  const sinSquared = Math.max(sin * sin, POLE * POLE);
  return (pPhi - pPsi * Math.cos(theta)) / (top.i1 * sinSquared);
}

function thetaAcceleration(top: Top, pPhi: number, pPsi: number, theta: number): number {
  const sin = Math.sin(theta);
  const cos = Math.cos(theta);
  const phiDot = phiDotAt(top, pPhi, pPsi, theta);
  return (top.i1 * phiDot ** 2 * sin * cos - pPsi * phiDot * sin + mgl(top) * sin) / top.i1;
}

/** Energie in J: kinetisch (Nutation, Präzession, Eigendrehung) plus potenziell m g l cos(theta). */
export function energy(
  top: Top,
  omega3: number,
  theta: number,
  thetaDot: number,
  phiDot: number,
): number {
  return (
    0.5 * top.i1 * (thetaDot ** 2 + phiDot ** 2 * Math.sin(theta) ** 2) +
    0.5 * top.i3 * omega3 ** 2 +
    mgl(top) * Math.cos(theta)
  );
}

export interface StepResult extends TopState {
  phiDot: number;
}

/**
 * Ein Schritt des klassischen Runge-Kutta-Verfahrens vierter Ordnung für theta. phi und psi folgen
 * aus den erhaltenen Impulsen, die Eigendrehung aus omega3 = psi' + phi' cos(theta).
 */
export function step(
  top: Top,
  omega3: number,
  pPhi: number,
  pPsi: number,
  state: TopState,
  dt: number,
): StepResult {
  const [theta = state.theta, thetaDot = state.thetaDot] = rk4Step(
    [state.theta, state.thetaDot],
    dt,
    ([t = 0, v = 0]) => [v, thetaAcceleration(top, pPhi, pPsi, t)],
  );
  const phiDotBefore = phiDotAt(top, pPhi, pPsi, state.theta);
  const phiDotAfter = phiDotAt(top, pPhi, pPsi, theta);
  const phiDot = 0.5 * (phiDotBefore + phiDotAfter);
  const psiDot = omega3 - phiDot * Math.cos(0.5 * (state.theta + theta));
  return {
    theta,
    thetaDot,
    phi: state.phi + dt * phiDot,
    psi: state.psi + dt * psiDot,
    phiDot: phiDotAfter,
  };
}

/** Figurenachse im Raum als Einheitsvektor (x, y, z), z zeigt nach oben. */
export function axisDirection(theta: number, phi: number): [number, number, number] {
  return [Math.sin(theta) * Math.sin(phi), -Math.sin(theta) * Math.cos(phi), Math.cos(theta)];
}

/** Drehmatrix Körper nach Raum, R = Rz(phi) Rx(theta) Rz(psi). Die dritte Spalte ist die Figurenachse. */
export function eulerMatrix(theta: number, phi: number, psi: number): number[][] {
  const cp = Math.cos(phi);
  const sp = Math.sin(phi);
  const ct = Math.cos(theta);
  const st = Math.sin(theta);
  const cs = Math.cos(psi);
  const ss = Math.sin(psi);
  return [
    [cp * cs - sp * ct * ss, -cp * ss - sp * ct * cs, sp * st],
    [sp * cs + cp * ct * ss, -sp * ss + cp * ct * cs, -cp * st],
    [st * ss, st * cs, ct],
  ];
}
