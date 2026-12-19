import { describe, expect, it } from 'vitest';
import { ParseError, compile, parse } from './expression';

const f = (source: string, x = 0, parameters = {}) => compile(source, parameters)(x);

describe('Auswertung', () => {
  it('Punkt vor Strich und Klammern', () => {
    expect(f('2+3*4')).toBe(14);
    expect(f('(2+3)*4')).toBe(20);
    expect(f('10-4-3')).toBe(3);
    expect(f('100/10/5')).toBe(2);
  });

  it('Potenz ist rechtsassoziativ und bindet stärker als unäres Minus', () => {
    expect(f('2^3^2')).toBe(512);
    expect(f('-x^2', 3)).toBe(-9);
    expect(f('(-x)^2', 3)).toBe(9);
    expect(f('2^-1')).toBe(0.5);
  });

  it('implizite Multiplikation', () => {
    expect(f('2x', 4)).toBe(8);
    expect(f('2(x+1)', 4)).toBe(10);
    expect(f('x(x-1)', 4)).toBe(12);
    expect(f('3sin(x)', Math.PI / 2)).toBeCloseTo(3, 12);
  });

  it('Funktionen und Konstanten', () => {
    expect(f('sin(pi/2)')).toBeCloseTo(1, 12);
    expect(f('e^1')).toBeCloseTo(Math.E, 12);
    expect(f('ln(exp(2))')).toBeCloseTo(2, 12);
    expect(f('sqrt(16)+abs(-3)')).toBe(7);
    expect(f('log(1000)')).toBeCloseTo(3, 12);
  });

  it('Parameter und deutsche Schreibweise', () => {
    expect(f('a*x^2+b', 2, { a: 3, b: 1 })).toBe(13);
    expect(f('1,5*x', 2)).toBe(3);
    expect(f('x²', 5)).toBe(25);
  });

  it('Definitionslücken liefern NaN oder Unendlich', () => {
    expect(Number.isNaN(f('sqrt(x)', -1))).toBe(true);
    expect(f('1/x', 0)).toBe(Infinity);
  });
});

describe('Fehler', () => {
  it('meldet Syntaxfehler', () => {
    expect(() => parse('')).toThrow(ParseError);
    expect(() => parse('2+')).toThrow(ParseError);
    expect(() => parse('(2+3')).toThrow(ParseError);
    expect(() => parse('2$3')).toThrow(ParseError);
    expect(() => parse('2 3 )')).toThrow(ParseError);
  });

  it('meldet unbekannte Namen', () => {
    expect(() => compile('y+1')).toThrow(/Unbekannter Name/);
    expect(() => compile('foo(x)')).toThrow(/Unbekannter Name/);
  });

  it('führt keinen Code aus', () => {
    expect(() => compile('alert(1)')).toThrow(ParseError);
    expect(() => compile('constructor')).toThrow(ParseError);
  });
});
