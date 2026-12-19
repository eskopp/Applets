import { describe, expect, it } from 'vitest';
import { capacity, configuration, electronCount, MOLECULES, occupy } from './mo';

const find = (symbol: string) => MOLECULES.find((m) => m.element.symbol === symbol)!;

describe('Bindungsordnung und Magnetismus', () => {
  const cases: [string, number, number, number][] = [
    ['H', 0, 1, 0],
    ['H', 1, 0.5, 1],
    ['He', 0, 0, 0],
    ['He', 1, 0.5, 1],
    ['Li', 0, 1, 0],
    ['Be', 0, 0, 0],
    ['B', 0, 1, 2],
    ['C', 0, 2, 0],
    ['N', 0, 3, 0],
    ['N', 1, 2.5, 1],
    ['O', 0, 2, 2],
    ['O', 1, 2.5, 1],
    ['O', -1, 1.5, 1],
    ['O', -2, 1, 0],
    ['F', 0, 1, 0],
    ['Ne', 0, 0, 0],
  ];
  it.each(cases)(
    '%s₂ mit Ladung %i: Bindungsordnung %f, ungepaarte Elektronen %i',
    (symbol, charge, order, unpaired) => {
      const result = occupy(find(symbol), charge);
      expect(result.bondOrder).toBe(order);
      expect(result.unpaired).toBe(unpaired);
      expect(result.paramagnetic).toBe(unpaired > 0);
    },
  );
});

describe('Besetzung', () => {
  it('erhält die Elektronenzahl', () => {
    for (const molecule of MOLECULES) {
      for (const charge of [-2, -1, 0, 1, 2]) {
        const electrons = electronCount(molecule, charge);
        if (electrons < 0 || electrons > capacity(molecule)) continue;
        const result = occupy(molecule, charge);
        const total = result.filled.flat().reduce((sum, n) => sum + n, 0);
        expect(total).toBe(electrons);
        expect(result.bonding + result.antibonding).toBe(electrons);
      }
    }
  });

  it('besetzt O2 nach Hund: die beiden π*-Orbitale je einfach, parallele Spins', () => {
    const molecule = find('O');
    const result = occupy(molecule);
    const index = molecule.levels.findIndex((level) => level.label === 'π* 2p');
    expect(result.filled[index]).toEqual([1, 1]);
  });

  it('kehrt die Reihenfolge von π2p und σ2p zwischen N2 und O2 um', () => {
    const names = (symbol: string) => find(symbol).levels.map((level) => level.label);
    expect(names('N').indexOf('π 2p')).toBeLessThan(names('N').indexOf('σ 2p'));
    expect(names('O').indexOf('σ 2p')).toBeLessThan(names('O').indexOf('π 2p'));
  });

  it('schreibt die Konfiguration von N2', () => {
    expect(configuration(find('N'), occupy(find('N')))).toBe('σ2s² σ*2s² π2p⁴ σ2p²');
  });

  it('weist zu viele Elektronen ab', () => {
    expect(() => occupy(find('H'), -3)).toThrow();
  });
});
