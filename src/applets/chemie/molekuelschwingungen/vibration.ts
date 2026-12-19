/**
 * Schwingungen zweiatomiger Moleküle (Morse-Potential) und Normalschwingungen von CO2 und H2O.
 * Spektroskopische Konstanten in cm^-1 und pm. Nichts in dieser Datei greift auf das DOM zu.
 */

export const H = 6.62607015e-34;
export const C = 2.99792458e10;
export const AMU = 1.6605390666e-27;

export interface Diatomic {
  id: string;
  label: string;
  /** Harmonische Wellenzahl in 1/cm. */
  omegaE: number;
  /** Anharmonizitätskonstante in 1/cm. */
  omegaEXe: number;
  /** Gleichgewichtsabstand in pm. */
  rE: number;
  /** Reduzierte Masse in u. */
  mu: number;
  /** Atommassen in u, Symbole. */
  atoms: [string, string];
  masses: [number, number];
  /** Ändert sich das Dipolmoment bei der Schwingung (IR-aktiv)? */
  irActive: boolean;
}

const reduced = (a: number, b: number) => (a * b) / (a + b);

/** Werte aus dem NIST Chemistry WebBook (Constants of Diatomic Molecules), auf die angegebenen Stellen gerundet. */
export const DIATOMICS: readonly Diatomic[] = [
  {
    id: 'HCl',
    label: 'HCl (Chlorwasserstoff)',
    omegaE: 2990.95,
    omegaEXe: 52.82,
    rE: 127.46,
    mu: reduced(1.00782503, 34.96885268),
    atoms: ['H', 'Cl'],
    masses: [1.00782503, 34.96885268],
    irActive: true,
  },
  {
    id: 'CO',
    label: 'CO (Kohlenmonoxid)',
    omegaE: 2169.81,
    omegaEXe: 13.29,
    rE: 112.83,
    mu: reduced(12, 15.99491462),
    atoms: ['C', 'O'],
    masses: [12, 15.99491462],
    irActive: true,
  },
  {
    id: 'H2',
    label: 'H₂ (Wasserstoff)',
    omegaE: 4401.21,
    omegaEXe: 121.34,
    rE: 74.14,
    mu: reduced(1.00782503, 1.00782503),
    atoms: ['H', 'H'],
    masses: [1.00782503, 1.00782503],
    irActive: false,
  },
  {
    id: 'N2',
    label: 'N₂ (Stickstoff)',
    omegaE: 2358.57,
    omegaEXe: 14.32,
    rE: 109.77,
    mu: reduced(14.003074, 14.003074),
    atoms: ['N', 'N'],
    masses: [14.003074, 14.003074],
    irActive: false,
  },
];

/** Dissoziationsenergie D_e in 1/cm aus omega_e²/(4 omega_e x_e). */
export const dissociationWavenumber = (m: Diatomic): number => m.omegaE ** 2 / (4 * m.omegaEXe);

/** Kraftkonstante k = mu (2 pi c omega_e)² in N/m. */
export const forceConstant = (m: Diatomic): number =>
  m.mu * AMU * (2 * Math.PI * C * m.omegaE) ** 2;

/** Parameter a des Morse-Potentials in 1/pm. */
export function morseA(m: Diatomic): number {
  const depth = H * C * dissociationWavenumber(m);
  return Math.sqrt(forceConstant(m) / (2 * depth)) * 1e-12;
}

/** Morse-Potential in 1/cm, r in pm. */
export function morsePotential(m: Diatomic, r: number): number {
  const d = dissociationWavenumber(m);
  return d * (1 - Math.exp(-morseA(m) * (r - m.rE))) ** 2;
}

/** Harmonisches Potential in 1/cm: (1/2) k (r - r_e)², r in pm. */
export function harmonicPotential(m: Diatomic, r: number): number {
  const x = (r - m.rE) * 1e-12;
  return (0.5 * forceConstant(m) * x * x) / (H * C);
}

/** Energie des Schwingungsniveaus v in 1/cm (Nullpunkt am Potentialminimum). */
export const levelWavenumber = (m: Diatomic, v: number): number =>
  m.omegaE * (v + 0.5) - m.omegaEXe * (v + 0.5) ** 2;

/** Höchstes gebundenes Niveau der Morse-Leiter. */
export const maxLevel = (m: Diatomic): number => Math.floor(m.omegaE / (2 * m.omegaEXe) - 0.5);

/** Wellenzahl des Übergangs 0 -> n in 1/cm (n = 1 Grundschwingung, n >= 2 Obertöne). */
export const transitionWavenumber = (m: Diatomic, n: number): number =>
  levelWavenumber(m, n) - levelWavenumber(m, 0);

/** Klassische Umkehrpunkte in pm bei der Energie `energy` (1/cm) unter D_e. */
export function turningPoints(m: Diatomic, energy: number): [number, number] {
  const ratio = Math.sqrt(Math.min(energy / dissociationWavenumber(m), 0.999999));
  const a = morseA(m);
  return [m.rE - Math.log(1 + ratio) / a, m.rE - Math.log(1 - ratio) / a];
}

/** Abstand der beiden Atome zur Zeit phase (0 bis 2 pi) einer klassischen Schwingung im Morse-Potential. */
export function distanceAt(m: Diatomic, v: number, phase: number): number {
  const [near, far] = turningPoints(m, levelWavenumber(m, v));
  return 0.5 * (near + far) - 0.5 * (far - near) * Math.cos(phase);
}

export interface Atom {
  symbol: string;
  mass: number;
  x: number;
  y: number;
}

export interface Mode {
  name: string;
  /** Wellenzahl in 1/cm. */
  wavenumber: number;
  irActive: boolean;
  ramanActive: boolean;
  /** Auslenkungen je Atom (x, y) in beliebigen Einheiten, Schwerpunkt in Ruhe. */
  displacement: [number, number][];
  note: string;
}

export interface Polyatomic {
  id: string;
  label: string;
  atoms: Atom[];
  modes: Mode[];
}

const O = 15.99491462;
const CARBON = 12;
const HYDROGEN = 1.00782503;

/** Verschiebt die Auslenkungen so, dass der Schwerpunkt ruht: das schwere Zentralatom gleicht aus. */
function balance(
  atoms: Atom[],
  displacement: [number, number][],
  center: number,
): [number, number][] {
  let px = 0;
  let py = 0;
  atoms.forEach((atom, i) => {
    if (i === center) return;
    px += atom.mass * (displacement[i]?.[0] ?? 0);
    py += atom.mass * (displacement[i]?.[1] ?? 0);
  });
  const centerMass = atoms[center]?.mass ?? 1;
  return displacement.map((d, i) => (i === center ? [-px / centerMass, -py / centerMass] : d));
}

function co2(): Polyatomic {
  const atoms: Atom[] = [
    { symbol: 'O', mass: O, x: -1.16, y: 0 },
    { symbol: 'C', mass: CARBON, x: 0, y: 0 },
    { symbol: 'O', mass: O, x: 1.16, y: 0 },
  ];
  return {
    id: 'CO2',
    label: 'CO₂ (Kohlendioxid)',
    atoms,
    modes: [
      {
        name: 'Symmetrische Streckschwingung ν₁',
        wavenumber: 1388,
        irActive: false,
        ramanActive: true,
        displacement: balance(
          atoms,
          [
            [-1, 0],
            [0, 0],
            [1, 0],
          ],
          1,
        ),
        note: 'Das Dipolmoment bleibt null, daher kein IR-Signal (Raman-aktiv).',
      },
      {
        name: 'Knickschwingung ν₂',
        wavenumber: 667,
        irActive: true,
        ramanActive: false,
        displacement: balance(
          atoms,
          [
            [0, 1],
            [0, 0],
            [0, 1],
          ],
          1,
        ),
        note: 'Zweifach entartet (in zwei Ebenen). Das Molekül ist kurzzeitig gewinkelt, ein Dipolmoment entsteht.',
      },
      {
        name: 'Asymmetrische Streckschwingung ν₃',
        wavenumber: 2349,
        irActive: true,
        ramanActive: false,
        displacement: balance(
          atoms,
          [
            [1, 0],
            [0, 0],
            [1, 0],
          ],
          1,
        ),
        note: 'Das Dipolmoment schwingt entlang der Achse, starke IR-Bande (Treibhauseffekt).',
      },
    ],
  };
}

function h2o(): Polyatomic {
  const bond = 0.9572;
  const half = (104.52 / 2) * (Math.PI / 180);
  const atoms: Atom[] = [
    { symbol: 'H', mass: HYDROGEN, x: -bond * Math.sin(half), y: -bond * Math.cos(half) },
    { symbol: 'O', mass: O, x: 0, y: 0 },
    { symbol: 'H', mass: HYDROGEN, x: bond * Math.sin(half), y: -bond * Math.cos(half) },
  ];
  const unit = (i: number): [number, number] => {
    const a = atoms[i]!;
    const length = Math.hypot(a.x, a.y);
    return [a.x / length, a.y / length];
  };
  const left = unit(0);
  const right = unit(2);
  const perpendicular = (u: [number, number], towardOther: number): [number, number] => {
    const p: [number, number] = [-u[1], u[0]];
    return p[0] * towardOther > 0 ? p : [-p[0], -p[1]];
  };
  const bendLeft = perpendicular(left, 1);
  const bendRight = perpendicular(right, -1);
  return {
    id: 'H2O',
    label: 'H₂O (Wasser)',
    atoms,
    modes: [
      {
        name: 'Symmetrische Streckschwingung ν₁',
        wavenumber: 3657,
        irActive: true,
        ramanActive: true,
        displacement: balance(atoms, [left, [0, 0], right], 1),
        note: 'Beide O–H-Bindungen werden gleichzeitig länger und kürzer. Schematisch, die echte Mode enthält einen kleinen Knickanteil.',
      },
      {
        name: 'Knickschwingung ν₂',
        wavenumber: 1595,
        irActive: true,
        ramanActive: true,
        displacement: balance(atoms, [bendLeft, [0, 0], bendRight], 1),
        note: 'Der H–O–H-Winkel öffnet und schließt sich.',
      },
      {
        name: 'Asymmetrische Streckschwingung ν₃',
        wavenumber: 3756,
        irActive: true,
        ramanActive: true,
        displacement: balance(atoms, [left, [0, 0], [-right[0], -right[1]]], 1),
        note: 'Eine Bindung wird länger, während die andere kürzer wird.',
      },
    ],
  };
}

export const POLYATOMICS: readonly Polyatomic[] = [co2(), h2o()];

/** Impuls und Drehimpuls um den Schwerpunkt für eine Mode, beide sollten null sein. */
export function momentum(molecule: Polyatomic, mode: Mode): { px: number; py: number } {
  let px = 0;
  let py = 0;
  molecule.atoms.forEach((atom, i) => {
    px += atom.mass * (mode.displacement[i]?.[0] ?? 0);
    py += atom.mass * (mode.displacement[i]?.[1] ?? 0);
  });
  return { px, py };
}
