/**
 * Gravitations-N-Körper-Problem in der Ebene, dimensionslos mit G = 1. Drei Integratoren zum Vergleich:
 * explizites Euler-Verfahren, Leapfrog (Geschwindigkeits-Verlet) und das klassische Runge-Kutta-Verfahren.
 * Nichts in dieser Datei greift auf das DOM zu.
 */

export interface Body {
  mass: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export type Integrator = 'euler' | 'leapfrog' | 'rk4';

/** Beschleunigungen aller Körper. `softening` verhindert unendliche Kräfte bei sehr kleinen Abständen. */
export function accelerations(bodies: readonly Body[], softening = 0): [number, number][] {
  const result: [number, number][] = bodies.map(() => [0, 0]);
  const soft2 = softening * softening;
  for (let i = 0; i < bodies.length; i += 1) {
    const a = bodies[i]!;
    for (let j = i + 1; j < bodies.length; j += 1) {
      const b = bodies[j]!;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const r2 = dx * dx + dy * dy + soft2;
      const inv = 1 / (r2 * Math.sqrt(r2));
      const ai = result[i]!;
      const aj = result[j]!;
      ai[0] += b.mass * dx * inv;
      ai[1] += b.mass * dy * inv;
      aj[0] -= a.mass * dx * inv;
      aj[1] -= a.mass * dy * inv;
    }
  }
  return result;
}

export const clone = (bodies: readonly Body[]): Body[] => bodies.map((b) => ({ ...b }));

function eulerStep(bodies: Body[], dt: number, softening: number): void {
  const acc = accelerations(bodies, softening);
  bodies.forEach((b, i) => {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vx += acc[i]![0] * dt;
    b.vy += acc[i]![1] * dt;
  });
}

function leapfrogStep(bodies: Body[], dt: number, softening: number): void {
  let acc = accelerations(bodies, softening);
  bodies.forEach((b, i) => {
    b.vx += 0.5 * dt * acc[i]![0];
    b.vy += 0.5 * dt * acc[i]![1];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  });
  acc = accelerations(bodies, softening);
  bodies.forEach((b, i) => {
    b.vx += 0.5 * dt * acc[i]![0];
    b.vy += 0.5 * dt * acc[i]![1];
  });
}

function rk4Step(bodies: Body[], dt: number, softening: number): void {
  const n = bodies.length;
  const pack = (list: readonly Body[]) => list.flatMap((b) => [b.x, b.y, b.vx, b.vy]);
  const derivative = (state: readonly number[]): number[] => {
    const list: Body[] = bodies.map((b, i) => ({
      mass: b.mass,
      x: state[4 * i]!,
      y: state[4 * i + 1]!,
      vx: state[4 * i + 2]!,
      vy: state[4 * i + 3]!,
    }));
    const acc = accelerations(list, softening);
    return list.flatMap((b, i) => [b.vx, b.vy, acc[i]![0], acc[i]![1]]);
  };
  const add = (a: readonly number[], b: readonly number[], f: number) =>
    a.map((v, i) => v + f * b[i]!);
  const y0 = pack(bodies);
  const k1 = derivative(y0);
  const k2 = derivative(add(y0, k1, dt / 2));
  const k3 = derivative(add(y0, k2, dt / 2));
  const k4 = derivative(add(y0, k3, dt));
  for (let i = 0; i < n; i += 1) {
    const b = bodies[i]!;
    for (let c = 0; c < 4; c += 1) {
      const index = 4 * i + c;
      const value =
        y0[index]! + (dt / 6) * (k1[index]! + 2 * k2[index]! + 2 * k3[index]! + k4[index]!);
      if (c === 0) b.x = value;
      else if (c === 1) b.y = value;
      else if (c === 2) b.vx = value;
      else b.vy = value;
    }
  }
}

export function step(bodies: Body[], dt: number, integrator: Integrator, softening = 0): void {
  if (integrator === 'euler') eulerStep(bodies, dt, softening);
  else if (integrator === 'leapfrog') leapfrogStep(bodies, dt, softening);
  else rk4Step(bodies, dt, softening);
}

export function kineticEnergy(bodies: readonly Body[]): number {
  return bodies.reduce((sum, b) => sum + 0.5 * b.mass * (b.vx * b.vx + b.vy * b.vy), 0);
}

export function potentialEnergy(bodies: readonly Body[], softening = 0): number {
  let sum = 0;
  for (let i = 0; i < bodies.length; i += 1) {
    for (let j = i + 1; j < bodies.length; j += 1) {
      const a = bodies[i]!;
      const b = bodies[j]!;
      sum -=
        (a.mass * b.mass) / Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2 + softening * softening);
    }
  }
  return sum;
}

export const totalEnergy = (bodies: readonly Body[], softening = 0): number =>
  kineticEnergy(bodies) + potentialEnergy(bodies, softening);

export const totalMomentum = (bodies: readonly Body[]): [number, number] => [
  bodies.reduce((s, b) => s + b.mass * b.vx, 0),
  bodies.reduce((s, b) => s + b.mass * b.vy, 0),
];

/** Drehimpuls um den Ursprung, z-Komponente. */
export const angularMomentum = (bodies: readonly Body[]): number =>
  bodies.reduce((s, b) => s + b.mass * (b.x * b.vy - b.y * b.vx), 0);

export function centerOfMass(bodies: readonly Body[]): [number, number] {
  const total = bodies.reduce((s, b) => s + b.mass, 0);
  return [
    bodies.reduce((s, b) => s + b.mass * b.x, 0) / total,
    bodies.reduce((s, b) => s + b.mass * b.y, 0) / total,
  ];
}

/** Verschiebt in das Schwerpunktsystem. */
export function recenter(bodies: Body[]): void {
  const total = bodies.reduce((s, b) => s + b.mass, 0);
  const [cx, cy] = centerOfMass(bodies);
  const [px, py] = totalMomentum(bodies);
  for (const b of bodies) {
    b.x -= cx;
    b.y -= cy;
    b.vx -= px / total;
    b.vy -= py / total;
  }
}

export interface Preset {
  id: string;
  label: string;
  description: string;
  bodies: Body[];
  /** Empfohlene Zeitschrittweite. */
  dt: number;
  /** Eine Zeiteinheit pro Sekunde Echtzeit mal diesem Faktor. */
  speed: number;
  /** Umlaufdauer oder charakteristische Zeit, falls bekannt. */
  period?: number;
  softening: number;
}

/** Zwei Körper auf einer Kreisbahn: Masse 1000 im Ursprung, Masse 1 im Abstand 1. */
function kepler(eccentricity = 0): Body[] {
  const central = 1000;
  const speed = Math.sqrt((central + 1) * (1 + eccentricity));
  const bodies: Body[] = [
    { mass: central, x: 0, y: 0, vx: 0, vy: 0 },
    { mass: 1, x: 1, y: 0, vx: 0, vy: speed },
  ];
  recenter(bodies);
  return bodies;
}

/** Die Acht von Chenciner und Montgomery (2000): drei gleiche Massen auf einer Bahn. */
function figureEight(): Body[] {
  const px = 0.97000436;
  const py = -0.24308753;
  const vx = 0.93240737;
  const vy = 0.86473146;
  return [
    { mass: 1, x: -px, y: -py, vx: vx / 2, vy: vy / 2 },
    { mass: 1, x: px, y: py, vx: vx / 2, vy: vy / 2 },
    { mass: 1, x: 0, y: 0, vx: -vx, vy: -vy },
  ];
}

/** Gleichseitiges Dreieck (Lagrange-Lösung): drei gleiche Massen rotieren starr. */
function lagrangeTriangle(): Body[] {
  const radius = 1;
  // Für drei Massen m im Abstand s ist omega² = 3 m / s³, mit s = sqrt(3) · radius.
  const side = Math.sqrt(3) * radius;
  const omega = Math.sqrt(3 / side ** 3);
  return [0, 1, 2].map((k) => {
    const angle = (2 * Math.PI * k) / 3 + Math.PI / 2;
    return {
      mass: 1,
      x: radius * Math.cos(angle),
      y: radius * Math.sin(angle),
      vx: -omega * radius * Math.sin(angle),
      vy: omega * radius * Math.cos(angle),
    };
  });
}

/** Das Pythagoräische Dreikörperproblem (Burrau 1913): Massen 3, 4, 5 ruhen an den Ecken eines 3-4-5-Dreiecks. */
function pythagorean(): Body[] {
  const bodies: Body[] = [
    { mass: 3, x: 1, y: 3, vx: 0, vy: 0 },
    { mass: 4, x: -2, y: -1, vx: 0, vy: 0 },
    { mass: 5, x: 1, y: -1, vx: 0, vy: 0 },
  ];
  recenter(bodies);
  return bodies;
}

/** Zentralstern mit vier Planeten auf Kreisbahnen. */
function planets(): Body[] {
  const star = 1000;
  const bodies: Body[] = [{ mass: star, x: 0, y: 0, vx: 0, vy: 0 }];
  [0.4, 0.7, 1, 1.6].forEach((radius, index) => {
    const angle = 1.7 * index;
    const speed = Math.sqrt(star / radius);
    bodies.push({
      mass: 0.5,
      x: radius * Math.cos(angle),
      y: radius * Math.sin(angle),
      vx: -speed * Math.sin(angle),
      vy: speed * Math.cos(angle),
    });
  });
  recenter(bodies);
  return bodies;
}

/** Ein Sternhaufen aus n gleichen Massen mit festem Zufallsstart. */
export function cluster(n: number, random: () => number): Body[] {
  const bodies: Body[] = [];
  for (let i = 0; i < n; i += 1) {
    const radius = 1.5 * Math.sqrt(random());
    const angle = 2 * Math.PI * random();
    bodies.push({
      mass: 1,
      x: radius * Math.cos(angle),
      y: radius * Math.sin(angle),
      vx: 0,
      vy: 0,
    });
  }
  // Kreisende Anfangsgeschwindigkeit um den Schwerpunkt nach der innerhalb liegenden Masse (Näherung).
  for (const b of bodies) {
    const r = Math.hypot(b.x, b.y);
    const inside = bodies.filter((other) => Math.hypot(other.x, other.y) < r).length;
    const speed = Math.sqrt(Math.max(inside, 1) / Math.max(r, 0.2)) * 0.7;
    b.vx = (-b.y / Math.max(r, 1e-9)) * speed;
    b.vy = (b.x / Math.max(r, 1e-9)) * speed;
  }
  recenter(bodies);
  return bodies;
}

export const PRESETS: readonly Preset[] = [
  {
    id: 'kepler',
    label: 'Zwei Körper: Kreisbahn',
    description:
      'Ein leichter Körper umkreist einen schweren. Umlaufdauer T = 2π/√(G M) bei Radius 1.',
    bodies: kepler(0),
    dt: 0.002,
    speed: 0.5,
    period: (2 * Math.PI) / Math.sqrt(1001),
    softening: 0,
  },
  {
    id: 'ellipse',
    label: 'Zwei Körper: Ellipse (e = 0,5)',
    description:
      'Gleiche Anfangsposition, aber größere Geschwindigkeit: eine Ellipse, die in Sonnennähe schneller durchlaufen wird.',
    bodies: kepler(0.5),
    dt: 0.001,
    speed: 0.5,
    softening: 0,
  },
  {
    id: 'eight',
    label: 'Drei Körper: Acht',
    description:
      'Drei gleiche Massen jagen einander auf einer liegenden Acht (Chenciner und Montgomery 2000). Die Bahn ist stabil, aber nur schwach.',
    bodies: figureEight(),
    dt: 0.002,
    speed: 1.5,
    period: 6.32591398,
    softening: 0,
  },
  {
    id: 'lagrange',
    label: 'Drei Körper: Lagrange-Dreieck',
    description:
      'Drei gleiche Massen am gleichseitigen Dreieck rotieren starr um den Schwerpunkt. Die Lösung ist für gleiche Massen instabil und fällt mit Rundungsfehlern allmählich auseinander.',
    bodies: lagrangeTriangle(),
    dt: 0.002,
    speed: 1.5,
    softening: 0,
  },
  {
    id: 'pythagorean',
    label: 'Drei Körper: Pythagoräisches Problem',
    description:
      'Burrau 1913: Massen 3, 4 und 5 starten in Ruhe an den Ecken eines 3-4-5-Dreiecks. Nach vielen engen Begegnungen wird ein Körper hinausgeschleudert.',
    bodies: pythagorean(),
    dt: 0.0005,
    speed: 2,
    softening: 0.002,
  },
  {
    id: 'planets',
    label: 'Stern mit vier Planeten',
    description:
      'Vier leichte Planeten umkreisen einen schweren Stern. Sie stören sich gegenseitig nur schwach.',
    bodies: planets(),
    dt: 0.001,
    speed: 0.25,
    softening: 0,
  },
];
