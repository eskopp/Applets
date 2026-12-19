import { describe, expect, it } from 'vitest';
import { compile } from '../../../lib/expression';
import { bisect, derivative, extrema, integrate, roots } from './analysis';

describe('Ableitung', () => {
  it('stimmt mit der exakten überein', () => {
    expect(derivative(compile('x^3'), 2)).toBeCloseTo(12, 6);
    expect(derivative(compile('sin(x)'), 1)).toBeCloseTo(Math.cos(1), 8);
    expect(derivative(compile('exp(x)'), 0.5)).toBeCloseTo(Math.exp(0.5), 7);
  });
});

describe('Nullstellen', () => {
  it('findet alle Nullstellen von x^3 - x', () => {
    const found = roots(compile('x^3-x'), -3, 3);
    expect(found).toHaveLength(3);
    expect(found[0]).toBeCloseTo(-1, 9);
    expect(found[1]).toBeCloseTo(0, 9);
    expect(found[2]).toBeCloseTo(1, 9);
  });

  it('findet die Nullstellen von sin(x) im Bereich 0 bis 10', () => {
    const found = roots(compile('sin(x)'), 0.1, 10);
    expect(found.map((x) => x / Math.PI).map(Math.round)).toEqual([1, 2, 3]);
  });

  it('hält eine Polstelle nicht für eine Nullstelle', () => {
    expect(roots(compile('1/x'), -2, 2)).toEqual([]);
    expect(roots(compile('tan(x)'), 1, 2)).toEqual([]);
  });

  it('bisect gibt bei fehlendem Vorzeichenwechsel null zurück', () => {
    expect(bisect(compile('x^2+1'), -1, 1)).toBeNull();
  });
});

describe('Extrema', () => {
  it('Parabel hat ein Minimum im Scheitel', () => {
    const found = extrema(compile('(x-1)^2+2'), -3, 5);
    expect(found).toHaveLength(1);
    expect(found[0]?.kind).toBe('Minimum');
    expect(found[0]?.x).toBeCloseTo(1, 4);
    expect(found[0]?.y).toBeCloseTo(2, 8);
  });

  it('x^3 - 3x hat ein Maximum bei -1 und ein Minimum bei 1', () => {
    const found = extrema(compile('x^3-3x'), -3, 3);
    expect(found.map((e) => [e.kind, Math.round(e.x)])).toEqual([
      ['Maximum', -1],
      ['Minimum', 1],
    ]);
  });
});

describe('Integral', () => {
  it('Polynome und Sinus', () => {
    expect(integrate(compile('x^2'), 0, 3)).toBeCloseTo(9, 10);
    expect(integrate(compile('sin(x)'), 0, Math.PI)).toBeCloseTo(2, 9);
    expect(integrate(compile('1/x'), 1, Math.E)).toBeCloseTo(1, 8);
  });

  it('ist vorzeichenrichtig und additiv', () => {
    const f = compile('x*exp(-x)');
    expect(integrate(f, 2, 0)).toBeCloseTo(-integrate(f, 0, 2), 12);
    expect(integrate(f, 0, 3)).toBeCloseTo(integrate(f, 0, 1) + integrate(f, 1, 3), 9);
  });
});
