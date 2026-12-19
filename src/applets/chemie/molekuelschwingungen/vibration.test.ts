import { describe, expect, it } from 'vitest';
import {
  AMU,
  C,
  DIATOMICS,
  H,
  POLYATOMICS,
  dissociationWavenumber,
  distanceAt,
  forceConstant,
  harmonicPotential,
  levelWavenumber,
  maxLevel,
  momentum,
  morseA,
  morsePotential,
  transitionWavenumber,
  turningPoints,
} from './vibration';

const hcl = DIATOMICS[0]!;
const co = DIATOMICS[1]!;

describe('Morse-Potential', () => {
  it('hat bei r_e den Wert null und nähert sich D_e', () => {
    for (const m of DIATOMICS) {
      expect(morsePotential(m, m.rE)).toBeCloseTo(0, 9);
      expect(morsePotential(m, m.rE + 2000) / dissociationWavenumber(m)).toBeCloseTo(1, 6);
    }
  });

  it('hat bei r_e die Krümmung der Kraftkonstante k', () => {
    const h = 0.01;
    const second =
      (morsePotential(hcl, hcl.rE + h) -
        2 * morsePotential(hcl, hcl.rE) +
        morsePotential(hcl, hcl.rE - h)) /
      (h * 1e-12) ** 2;
    const k = second * H * C;
    expect(k / forceConstant(hcl)).toBeCloseTo(1, 4);
  });

  it('HCl hat die Kraftkonstante 516 N/m', () => {
    expect(forceConstant(hcl)).toBeGreaterThan(510);
    expect(forceConstant(hcl)).toBeLessThan(522);
  });

  it('nahe r_e stimmen Morse- und harmonisches Potential überein', () => {
    const r = hcl.rE + 1;
    expect(morsePotential(hcl, r) / harmonicPotential(hcl, r)).toBeCloseTo(1, 1);
  });

  it('der Parameter a liegt bei HCl um 0,0175 pro pm (1,75 pro Å)', () => {
    expect(morseA(hcl)).toBeGreaterThan(0.017);
    expect(morseA(hcl)).toBeLessThan(0.018);
  });
});

describe('Energieniveaus', () => {
  it('HCl: Grundschwingung 2885 cm⁻¹, erster Oberton 5665 cm⁻¹', () => {
    expect(transitionWavenumber(hcl, 1)).toBeCloseTo(2885.3, 0);
    expect(transitionWavenumber(hcl, 2)).toBeCloseTo(5665.0, 0);
  });

  it('CO: Grundschwingung 2143 cm⁻¹', () => {
    expect(transitionWavenumber(co, 1)).toBeCloseTo(2143.2, 0);
  });

  it('die Niveaus liegen unter D_e, das höchste gebundene Niveau ist sinnvoll', () => {
    for (const m of DIATOMICS) {
      const top = maxLevel(m);
      expect(top).toBeGreaterThan(5);
      expect(levelWavenumber(m, top)).toBeLessThan(dissociationWavenumber(m));
    }
  });

  it('der Abstand der Niveaus nimmt ab (Anharmonizität)', () => {
    expect(levelWavenumber(hcl, 2) - levelWavenumber(hcl, 1)).toBeLessThan(
      levelWavenumber(hcl, 1) - levelWavenumber(hcl, 0),
    );
  });

  it('die Umkehrpunkte liegen im Potential auf der Energie des Niveaus', () => {
    const energy = levelWavenumber(hcl, 3);
    const [near, far] = turningPoints(hcl, energy);
    expect(morsePotential(hcl, near)).toBeCloseTo(energy, 5);
    expect(morsePotential(hcl, far)).toBeCloseTo(energy, 5);
    expect(far - hcl.rE).toBeGreaterThan(hcl.rE - near);
  });

  it('der klassische Abstand pendelt zwischen den Umkehrpunkten', () => {
    const [near, far] = turningPoints(hcl, levelWavenumber(hcl, 2));
    expect(distanceAt(hcl, 2, 0)).toBeCloseTo(near, 8);
    expect(distanceAt(hcl, 2, Math.PI)).toBeCloseTo(far, 8);
  });

  it('IR-Aktivität: nur heteronukleare Moleküle', () => {
    expect(DIATOMICS.map((m) => m.irActive)).toEqual([true, true, false, false]);
  });

  it('Konstanten sind SI-konsistent', () => {
    expect(AMU).toBeCloseTo(1.6605e-27, 30);
  });
});

describe('Normalschwingungen', () => {
  it('der Schwerpunkt ruht bei jeder Mode', () => {
    for (const molecule of POLYATOMICS) {
      for (const mode of molecule.modes) {
        const { px, py } = momentum(molecule, mode);
        expect(px).toBeCloseTo(0, 10);
        expect(py).toBeCloseTo(0, 10);
      }
    }
  });

  it('CO2: symmetrische Streckschwingung ist IR-inaktiv, die anderen beiden sind aktiv', () => {
    const modes = POLYATOMICS[0]!.modes;
    expect(modes.map((m) => m.irActive)).toEqual([false, true, true]);
    expect(modes.map((m) => m.wavenumber)).toEqual([1388, 667, 2349]);
  });

  it('H2O hat drei IR-aktive Moden', () => {
    expect(POLYATOMICS[1]!.modes.every((m) => m.irActive)).toBe(true);
  });

  it('H2O: die Knickschwingung ändert den Winkel, die Streckschwingungen die Bindungslänge', () => {
    const molecule = POLYATOMICS[1]!;
    const [stretch, bend] = molecule.modes as [
      (typeof molecule.modes)[0],
      (typeof molecule.modes)[0],
    ];
    const bondChange = (mode: typeof stretch) => {
      const o = molecule.atoms[1]!;
      const h = molecule.atoms[0]!;
      const dx = h.x - o.x;
      const dy = h.y - o.y;
      const d = mode.displacement[0]!;
      const dO = mode.displacement[1]!;
      return ((d[0] - dO[0]) * dx + (d[1] - dO[1]) * dy) / Math.hypot(dx, dy);
    };
    expect(Math.abs(bondChange(stretch))).toBeGreaterThan(0.9);
    expect(Math.abs(bondChange(bend))).toBeLessThan(0.1);
  });
});
