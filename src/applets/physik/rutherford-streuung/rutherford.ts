/**
 * Rutherford-Streuung: Streuung eines geladenen Teilchens am Coulomb-Feld eines ruhenden, punktförmigen Kerns.
 * Längen in fm, Energien in MeV, falls nicht anders angegeben. Nichts in dieser Datei greift auf das DOM zu.
 */

/** e²/(4π ε0) in MeV fm. */
export const COULOMB_MEV_FM = 1.439964548;

/** Kleinster Abstand bei zentralem Stoß, bei dem die ganze kinetische Energie in potenzielle umgewandelt ist: d = z Z e²/(4π ε0 E). */
export const closestApproachHeadOn = (
  projectileCharge: number,
  targetCharge: number,
  energyMeV: number,
): number => (projectileCharge * targetCharge * COULOMB_MEV_FM) / energyMeV;

/** Streuwinkel in rad bei Stoßparameter b: tan(θ/2) = d / (2b). */
export const scatteringAngle = (d: number, b: number): number => 2 * Math.atan2(d, 2 * b);

/** Stoßparameter für den Streuwinkel θ (Umkehrung): b = (d/2) cot(θ/2). */
export const impactParameter = (d: number, theta: number): number => d / 2 / Math.tan(theta / 2);

/** Kleinster Abstand vom Kern bei Stoßparameter b: r_min = (d/2)(1 + √(1 + (2b/d)²)). */
export const closestApproach = (d: number, b: number): number =>
  (d / 2) * (1 + Math.sqrt(1 + ((2 * b) / d) ** 2));

/** Differentieller Wirkungsquerschnitt dσ/dΩ = (d/4)² / sin⁴(θ/2), in fm². */
export const differentialCrossSection = (d: number, theta: number): number =>
  (d / 4) ** 2 / Math.sin(theta / 2) ** 4;

/** Kernradius nach R = 1,2 fm A^(1/3). */
export const nuclearRadius = (massNumber: number): number => 1.2 * Math.cbrt(massNumber);

/**
 * Der Kern ist keine Punktladung: Ab dem Energiewert, bei dem der Abstand `contactDistance` erreicht wird,
 * gilt die Rutherford-Formel nicht mehr (zentrale Stöße berühren den Kern).
 */
export const rutherfordLimitEnergy = (
  projectileCharge: number,
  targetCharge: number,
  contactDistance: number,
): number => (projectileCharge * targetCharge * COULOMB_MEV_FM) / contactDistance;

export interface PathPoint {
  x: number;
  y: number;
}

/**
 * Bahn eines Teilchens in dimensionslosen Einheiten (Länge d, Anfangsgeschwindigkeit 1, Masse 1), numerisch mit RK4
 * und adaptivem Schritt integriert. Das Teilchen startet bei x = -startDistance mit Stoßparameter b und läuft
 * bis x = +startDistance oder bis r = startDistance.
 */
export interface Trajectory {
  points: PathPoint[];
  /** Streuwinkel gegen die ursprüngliche Richtung in rad. */
  angle: number;
  /** Kleinster Abstand vom Kern (Einheiten von d). */
  minimumDistance: number;
  /** Betrag der Geschwindigkeit und Drehimpuls am Ende, zur Kontrolle der Erhaltungssätze. */
  finalSpeed: number;
  finalAngularMomentum: number;
}

export function trajectory(b: number, startDistance = 30): Trajectory {
  // a = (1/2) r / |r|³ : aus E = 1/2 und k z Z = d E = 1/2 bei d = 1.
  const accel = (x: number, y: number): [number, number] => {
    const r3 = (x * x + y * y) ** 1.5;
    return [(0.5 * x) / r3, (0.5 * y) / r3];
  };
  let x = -startDistance;
  let y = b;
  let vx = 1;
  let vy = 0;
  const points: PathPoint[] = [{ x, y }];
  let minimumDistance = Math.hypot(x, y);
  for (let i = 0; i < 200000; i += 1) {
    const r = Math.hypot(x, y);
    const dt = Math.min((0.02 * r) / Math.hypot(vx, vy), 0.5);
    const [a1x, a1y] = accel(x, y);
    const [a2x, a2y] = accel(x + 0.5 * dt * vx, y + 0.5 * dt * vy);
    const k2vx = vx + 0.5 * dt * a1x;
    const k2vy = vy + 0.5 * dt * a1y;
    const [a3x, a3y] = accel(x + 0.5 * dt * k2vx, y + 0.5 * dt * k2vy);
    const k3vx = vx + 0.5 * dt * a2x;
    const k3vy = vy + 0.5 * dt * a2y;
    const [a4x, a4y] = accel(x + dt * k3vx, y + dt * k3vy);
    const k4vx = vx + dt * a3x;
    const k4vy = vy + dt * a3y;
    x += (dt / 6) * (vx + 2 * k2vx + 2 * k3vx + k4vx);
    y += (dt / 6) * (vy + 2 * k2vy + 2 * k3vy + k4vy);
    vx += (dt / 6) * (a1x + 2 * a2x + 2 * a3x + a4x);
    vy += (dt / 6) * (a1y + 2 * a2y + 2 * a3y + a4y);
    minimumDistance = Math.min(minimumDistance, Math.hypot(x, y));
    if (i % 3 === 0) points.push({ x, y });
    if (Math.hypot(x, y) > startDistance && x > 0) break;
  }
  points.push({ x, y });
  return {
    points,
    angle: Math.atan2(vy, vx),
    minimumDistance,
    finalSpeed: Math.hypot(vx, vy),
    finalAngularMomentum: x * vy - y * vx,
  };
}

/** Streuwinkel für gleichverteilte Stoßparameter im Strahl vom Radius `beamRadius` (Ziehungen aus `random`). */
export function sampleAngles(
  d: number,
  beamRadius: number,
  count: number,
  random: () => number,
): number[] {
  return Array.from({ length: count }, () => scatteringAngle(d, beamRadius * Math.sqrt(random())));
}

export interface Bin {
  lower: number;
  upper: number;
  count: number;
  /** Zählrate pro Raumwinkel, ΔN/ΔΩ. */
  perSolidAngle: number;
  /** Erwartete Zählrate pro Raumwinkel für den Strahl, exakt über die Bingrenzen integriert. */
  expected: number;
}

export function histogram(
  angles: readonly number[],
  d: number,
  beamRadius: number,
  binCount: number,
): Bin[] {
  const edge = (i: number) => (i * Math.PI) / binCount;
  const counts = new Array<number>(binCount).fill(0);
  for (const angle of angles) {
    const index = Math.min(binCount - 1, Math.floor((angle / Math.PI) * binCount));
    counts[index]! += 1;
  }
  return counts.map((count, i) => {
    const lower = edge(i);
    const upper = edge(i + 1);
    const solid = 2 * Math.PI * (Math.cos(lower) - Math.cos(upper));
    const reach = (angle: number) =>
      Math.min(beamRadius, impactParameter(d, Math.max(angle, 1e-9)));
    const expectedCount =
      (angles.length * (reach(lower) ** 2 - reach(upper) ** 2)) / beamRadius ** 2;
    return {
      lower,
      upper,
      count,
      perSolidAngle: count / solid,
      expected: expectedCount / solid,
    };
  });
}

export interface Target {
  id: string;
  label: string;
  z: number;
  massNumber: number;
}

export const TARGETS: readonly Target[] = [
  { id: 'au', label: 'Gold (Z = 79)', z: 79, massNumber: 197 },
  { id: 'ag', label: 'Silber (Z = 47)', z: 47, massNumber: 108 },
  { id: 'cu', label: 'Kupfer (Z = 29)', z: 29, massNumber: 64 },
  { id: 'al', label: 'Aluminium (Z = 13)', z: 13, massNumber: 27 },
  { id: 'be', label: 'Beryllium (Z = 4)', z: 4, massNumber: 9 },
];
