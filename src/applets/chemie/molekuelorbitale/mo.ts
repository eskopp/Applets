/**
 * Molekülorbital-Schema homonuklearer zweiatomiger Moleküle (H2 bis Ne2) nach der LCAO-Näherung.
 * Besetzung nach Aufbauprinzip, Hundscher Regel und Pauli-Verbot. Nichts in dieser Datei greift auf das DOM zu.
 */

export interface Element {
  symbol: string;
  /** Zahl der Valenzelektronen je Atom. */
  valence: number;
}

export type Kind = 'bindend' | 'antibindend';

export interface MoLevel {
  label: string;
  /** Anzahl entarteter Orbitale (1 für sigma, 2 für pi). */
  slots: number;
  kind: Kind;
  /** Relative Höhe von 0 (tief) bis 1 (hoch), nur für die Zeichnung. */
  height: number;
}

export interface Molecule {
  id: string;
  label: string;
  element: Element;
  /** Valenz-Atomorbitale je Atom, von unten nach oben: Name und Höhe. */
  atomic: { label: string; slots: number; height: number }[];
  levels: MoLevel[];
}

const sigma = (label: string, kind: Kind, height: number): MoLevel => ({
  label,
  slots: 1,
  kind,
  height,
});
const pi = (label: string, kind: Kind, height: number): MoLevel => ({
  label,
  slots: 2,
  kind,
  height,
});

const ONE_S = [{ label: '1s', slots: 1, height: 0.5 }];
const TWO_P = [
  { label: '2s', slots: 1, height: 0.25 },
  { label: '2p', slots: 3, height: 0.68 },
];

/** Bis N2 liegen die pi-Orbitale unter sigma(2p), weil 2s und 2p mischen. Ab O2 ist es umgekehrt. */
const earlyPeriod2 = (): MoLevel[] => [
  sigma('σ 2s', 'bindend', 0.06),
  sigma('σ* 2s', 'antibindend', 0.36),
  pi('π 2p', 'bindend', 0.52),
  sigma('σ 2p', 'bindend', 0.62),
  pi('π* 2p', 'antibindend', 0.76),
  sigma('σ* 2p', 'antibindend', 0.94),
];
const latePeriod2 = (): MoLevel[] => [
  sigma('σ 2s', 'bindend', 0.06),
  sigma('σ* 2s', 'antibindend', 0.36),
  sigma('σ 2p', 'bindend', 0.5),
  pi('π 2p', 'bindend', 0.6),
  pi('π* 2p', 'antibindend', 0.76),
  sigma('σ* 2p', 'antibindend', 0.94),
];

const oneS = (): MoLevel[] => [sigma('σ 1s', 'bindend', 0.2), sigma('σ* 1s', 'antibindend', 0.8)];

function molecule(symbol: string, valence: number, kind: 'h' | 'early' | 'late'): Molecule {
  return {
    id: `${symbol}2`,
    label: `${symbol}₂`,
    element: { symbol, valence },
    atomic: kind === 'h' ? ONE_S : TWO_P,
    levels: kind === 'h' ? oneS() : kind === 'early' ? earlyPeriod2() : latePeriod2(),
  };
}

export const MOLECULES: readonly Molecule[] = [
  molecule('H', 1, 'h'),
  molecule('He', 2, 'h'),
  molecule('Li', 1, 'early'),
  molecule('Be', 2, 'early'),
  molecule('B', 3, 'early'),
  molecule('C', 4, 'early'),
  molecule('N', 5, 'early'),
  molecule('O', 6, 'late'),
  molecule('F', 7, 'late'),
  molecule('Ne', 8, 'late'),
];

export interface Occupancy {
  /** Je Niveau eine Liste je Orbital mit der Elektronenzahl 0, 1 oder 2. */
  filled: number[][];
  electrons: number;
  bonding: number;
  antibonding: number;
  bondOrder: number;
  unpaired: number;
  paramagnetic: boolean;
}

export const capacity = (molecule: Molecule): number =>
  molecule.levels.reduce((sum, level) => sum + 2 * level.slots, 0);

export const electronCount = (molecule: Molecule, charge: number): number =>
  2 * molecule.element.valence - charge;

/** Füllt die Molekülorbitale von unten nach oben, entartete Orbitale zuerst einfach (Hundsche Regel). */
export function occupy(molecule: Molecule, charge = 0): Occupancy {
  const electrons = electronCount(molecule, charge);
  if (electrons < 0 || electrons > capacity(molecule)) {
    throw new RangeError('Diese Elektronenzahl passt nicht in die Valenz-Molekülorbitale');
  }
  let remaining = electrons;
  const filled = molecule.levels.map((level) => {
    const slots = new Array<number>(level.slots).fill(0);
    for (let pass = 0; pass < 2; pass += 1) {
      for (let i = 0; i < slots.length && remaining > 0; i += 1) {
        slots[i] = (slots[i] ?? 0) + 1;
        remaining -= 1;
      }
    }
    return slots;
  });
  let bonding = 0;
  let antibonding = 0;
  let unpaired = 0;
  molecule.levels.forEach((level, index) => {
    const count = (filled[index] ?? []).reduce((sum, n) => sum + n, 0);
    if (level.kind === 'bindend') bonding += count;
    else antibonding += count;
    unpaired += (filled[index] ?? []).filter((n) => n === 1).length;
  });
  return {
    filled,
    electrons,
    bonding,
    antibonding,
    bondOrder: (bonding - antibonding) / 2,
    unpaired,
    paramagnetic: unpaired > 0,
  };
}

const SUPERSCRIPT = ['⁰', '¹', '²', '³', '⁴'];

/** Elektronenkonfiguration wie σ2s² σ*2s² π2p⁴ . */
export function configuration(molecule: Molecule, occupancy: Occupancy): string {
  return molecule.levels
    .map((level, index) => {
      const count = (occupancy.filled[index] ?? []).reduce((sum, n) => sum + n, 0);
      return count > 0 ? `${level.label.replace(' ', '')}${SUPERSCRIPT[count] ?? count}` : '';
    })
    .filter(Boolean)
    .join(' ');
}
