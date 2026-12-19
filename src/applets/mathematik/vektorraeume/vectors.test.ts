import { describe, expect, it } from 'vitest';
import {
  combine,
  coordinates,
  dependency,
  determinant3,
  isBasis,
  isIndependent,
  parseVector,
  rank,
  type V3,
} from './vectors';

const e1: V3 = [1, 0, 0];
const e2: V3 = [0, 1, 0];
const e3: V3 = [0, 0, 1];

describe('Rang und Unabhängigkeit', () => {
  it('Standardbasis', () => {
    expect(rank([e1, e2, e3])).toBe(3);
    expect(isBasis([e1, e2, e3])).toBe(true);
  });

  it('abhängige Vektoren: v3 = v1 + v2', () => {
    const vectors: V3[] = [
      [1, 2, 0],
      [0, 1, 1],
      [1, 3, 1],
    ];
    expect(rank(vectors)).toBe(2);
    expect(isIndependent(vectors)).toBe(false);
    expect(isBasis(vectors)).toBe(false);
  });

  it('vier Vektoren im R³ sind immer abhängig', () => {
    expect(isIndependent([e1, e2, e3, [3, -1, 2]])).toBe(false);
  });

  it('Nullvektor macht abhängig, ein Vektor ungleich null ist unabhängig', () => {
    expect(isIndependent([[0, 0, 0]])).toBe(false);
    expect(isIndependent([[1, 2, 3]])).toBe(true);
    expect(rank([])).toBe(0);
  });

  it('der Rang stimmt mit |det| ≠ 0 überein', () => {
    const a: V3 = [2, 0, 1];
    const b: V3 = [1, 3, 0];
    const c: V3 = [0, 1, 4];
    expect(Math.abs(determinant3(a, b, c))).toBeGreaterThan(1e-9);
    expect(rank([a, b, c])).toBe(3);
    expect(determinant3(a, b, [3, 3, 1])).toBeCloseTo(0, 12);
  });
});

describe('Abhängigkeitsrelation', () => {
  it('erfüllt Σ cᵢ vᵢ = 0 und ist nicht trivial', () => {
    const vectors: V3[] = [
      [1, 2, 0],
      [0, 1, 1],
      [1, 3, 1],
    ];
    const c = dependency(vectors)!;
    expect(c.some((x) => Math.abs(x) > 1e-9)).toBe(true);
    const sum = combine(vectors, c);
    for (const x of sum) expect(x).toBeCloseTo(0, 10);
  });

  it('gibt null bei unabhängigen Vektoren', () => {
    expect(dependency([e1, e2])).toBeNull();
  });

  it('zwei parallele Vektoren', () => {
    const c = dependency([
      [1, 2, 3],
      [2, 4, 6],
    ])!;
    const sum = combine(
      [
        [1, 2, 3],
        [2, 4, 6],
      ],
      c,
    );
    for (const x of sum) expect(x).toBeCloseTo(0, 10);
  });
});

describe('Koordinaten', () => {
  it('berechnet die Koordinaten und kombiniert wieder zu w', () => {
    const basis: V3[] = [
      [1, 1, 0],
      [0, 1, 1],
      [1, 0, 1],
    ];
    const w: V3 = [3, 2, 1];
    const c = coordinates(basis, w)!;
    const back = combine(basis, c);
    expect(back[0]).toBeCloseTo(3, 10);
    expect(back[1]).toBeCloseTo(2, 10);
    expect(back[2]).toBeCloseTo(1, 10);
  });

  it('null, wenn w nicht in der linearen Hülle liegt oder die Vektoren abhängig sind', () => {
    expect(coordinates([e1, e2], [0, 0, 1])).toBeNull();
    expect(coordinates([e1, [2, 0, 0]], [1, 0, 0])).toBeNull();
  });

  it('Ebene: w in der Ebene hat Koordinaten', () => {
    const c = coordinates([e1, e2], [2, -3, 0])!;
    expect(c[0]).toBeCloseTo(2, 12);
    expect(c[1]).toBeCloseTo(-3, 12);
  });
});

describe('Eingabe', () => {
  it('liest Vektoren mit Leerzeichen, Semikolon und Dezimalkomma', () => {
    expect(parseVector('1 0 0')).toEqual([1, 0, 0]);
    expect(parseVector('1,5; -2; 0.5')).toEqual([1.5, -2, 0.5]);
    expect(parseVector('1 2')).toBeNull();
    expect(parseVector('a b c')).toBeNull();
  });
});
