import { describe, expect, it } from 'vitest';
import {
  levelEnergyEv,
  lineName,
  photonEnergyEv,
  region,
  seriesLimitNm,
  SPECIES,
  wavelengthNm,
  wavelengthToRgb,
  wavenumber,
} from './spectrum';

const [hydrogen, deuterium, helium] = SPECIES as [
  (typeof SPECIES)[0],
  (typeof SPECIES)[0],
  (typeof SPECIES)[0],
];

describe('Wasserstoff', () => {
  it('Lyman-α liegt bei 121,57 nm (Vakuum)', () => {
    expect(wavelengthNm(hydrogen, 1, 2)).toBeCloseTo(121.567, 2);
  });
  it('Balmer-α liegt bei 656,47 nm (Vakuum)', () => {
    expect(wavelengthNm(hydrogen, 2, 3)).toBeCloseTo(656.47, 1);
  });
  it('Balmer-Seriengrenze liegt bei 364,7 nm', () => {
    expect(seriesLimitNm(hydrogen, 2)).toBeCloseTo(364.7, 1);
  });
  it('Ionisierungsenergie ist 13,598 eV', () => {
    expect(-levelEnergyEv(hydrogen, 1)).toBeCloseTo(13.598, 3);
  });
  it('Photonenenergie ist Energiedifferenz der Niveaus', () => {
    expect(photonEnergyEv(hydrogen, 2, 5)).toBeCloseTo(
      levelEnergyEv(hydrogen, 5) - levelEnergyEv(hydrogen, 2),
      10,
    );
  });
  it('Paschen-α liegt im Infraroten bei 1875,6 nm (Vakuum)', () => {
    expect(wavelengthNm(hydrogen, 3, 4)).toBeCloseTo(1875.6, 0);
    expect(region(1875)).toBe('IR');
  });
});

describe('Isotope und Ionen', () => {
  it('Deuterium verschiebt Balmer-α um 0,18 nm zu kürzeren Wellen', () => {
    const shift = wavelengthNm(hydrogen, 2, 3) - wavelengthNm(deuterium, 2, 3);
    expect(shift).toBeGreaterThan(0.17);
    expect(shift).toBeLessThan(0.19);
  });
  it('He⁺ hat die Linie 4 -> 3 bei 468,6 nm', () => {
    expect(wavelengthNm(helium, 3, 4)).toBeCloseTo(468.7, 0);
  });
  it('He⁺ hat vierfache Wellenzahl gegenüber H bei gleichem Übergang', () => {
    expect(wavenumber(helium, 1, 2) / wavenumber(hydrogen, 1, 2)).toBeCloseTo(4, 2);
  });
});

describe('Hilfsfunktionen', () => {
  it('weist ungültige Übergänge ab', () => {
    expect(() => wavenumber(hydrogen, 3, 2)).toThrow();
  });
  it('benennt Linien', () => {
    expect(lineName(2, 3)).toBe('Balmer-α');
    expect(lineName(1, 3)).toBe('Lyman-β');
  });
  it('färbt nur sichtbares Licht', () => {
    expect(wavelengthToRgb(300)).toBeNull();
    expect(wavelengthToRgb(656)?.[0]).toBeGreaterThan(200);
    expect(wavelengthToRgb(486)?.[2]).toBeGreaterThan(200);
  });
});
