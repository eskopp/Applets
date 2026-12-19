/** Spektrum wasserstoffähnlicher Atome nach der Rydberg-Formel. Nichts in dieser Datei greift auf das DOM zu. */

/** Rydberg-Konstante für unendlich schwere Kerne in 1/m (CODATA 2018). */
export const RYDBERG_INFINITY = 10973731.56816;
/** Produkt h c in eV m (CODATA 2018). */
export const HC_EV_M = 1.239841984e-6;

export interface Species {
  id: string;
  label: string;
  /** Kernladungszahl. */
  z: number;
  /** Kernmasse geteilt durch Elektronenmasse. */
  nucleusMass: number;
}

export const SPECIES: readonly Species[] = [
  { id: 'H', label: 'Wasserstoff ¹H', z: 1, nucleusMass: 1836.15267343 },
  { id: 'D', label: 'Deuterium ²H', z: 1, nucleusMass: 3670.48296788 },
  { id: 'He+', label: 'Helium-Ion He⁺', z: 2, nucleusMass: 7294.29954136 },
];

/** Rydberg-Konstante mit Mitbewegung des Kerns (reduzierte Masse) in 1/m. */
export const rydberg = (species: Species): number =>
  RYDBERG_INFINITY / (1 + 1 / species.nucleusMass);

/** Wellenzahl des Übergangs n2 -> n1 in 1/m. */
export function wavenumber(species: Species, lower: number, upper: number): number {
  if (!(upper > lower && lower >= 1)) throw new RangeError('Es muss n2 > n1 >= 1 gelten');
  return rydberg(species) * species.z ** 2 * (1 / lower ** 2 - 1 / upper ** 2);
}

/** Wellenlänge des Übergangs im Vakuum in nm. */
export const wavelengthNm = (species: Species, lower: number, upper: number): number =>
  1e9 / wavenumber(species, lower, upper);

/** Photonenenergie des Übergangs in eV. */
export const photonEnergyEv = (species: Species, lower: number, upper: number): number =>
  HC_EV_M * wavenumber(species, lower, upper);

/** Energie des Niveaus n in eV, Nullpunkt bei der Ionisierung. */
export const levelEnergyEv = (species: Species, n: number): number =>
  -HC_EV_M * rydberg(species) * (species.z / n) ** 2;

/** Seriengrenze (n2 gegen unendlich) in nm. */
export const seriesLimitNm = (species: Species, lower: number): number =>
  1e9 / (rydberg(species) * species.z ** 2 * (1 / lower ** 2));

export type Region = 'UV' | 'sichtbar' | 'IR';

export function region(nm: number): Region {
  if (nm < 380) return 'UV';
  if (nm <= 780) return 'sichtbar';
  return 'IR';
}

const SERIES_NAMES: Record<number, string> = {
  1: 'Lyman',
  2: 'Balmer',
  3: 'Paschen',
  4: 'Brackett',
  5: 'Pfund',
  6: 'Humphreys',
};

export const seriesName = (lower: number): string => SERIES_NAMES[lower] ?? `n = ${lower}`;

const GREEK = ['α', 'β', 'γ', 'δ', 'ε', 'ζ', 'η', 'θ'];

/** Linienname wie Lyman-α, Balmer-β, … */
export function lineName(lower: number, upper: number): string {
  const index = upper - lower - 1;
  return `${seriesName(lower)}-${GREEK[index] ?? `(${upper})`}`;
}

/** Näherung der Farbe sichtbaren Lichts (Dan Bruton), Werte von 0 bis 255. Außerhalb: null. */
export function wavelengthToRgb(nm: number): [number, number, number] | null {
  if (nm < 380 || nm > 780) return null;
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm < 440) {
    r = -(nm - 440) / 60;
    b = 1;
  } else if (nm < 490) {
    g = (nm - 440) / 50;
    b = 1;
  } else if (nm < 510) {
    g = 1;
    b = -(nm - 510) / 20;
  } else if (nm < 580) {
    r = (nm - 510) / 70;
    g = 1;
  } else if (nm < 645) {
    r = 1;
    g = -(nm - 645) / 65;
  } else {
    r = 1;
  }
  let factor = 1;
  if (nm < 420) factor = 0.3 + (0.7 * (nm - 380)) / 40;
  else if (nm > 700) factor = 0.3 + (0.7 * (780 - nm)) / 80;
  const gamma = 0.8;
  const scale = (v: number) => Math.round(255 * (v * factor) ** gamma);
  return [scale(r), scale(g), scale(b)];
}
