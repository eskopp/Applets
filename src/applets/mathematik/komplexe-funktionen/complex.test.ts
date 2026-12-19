import { describe, expect, it } from 'vitest';
import {
  ParseError,
  abs,
  arg,
  compileComplex,
  cx,
  domainColor,
  exp,
  ln,
  mul,
  pow,
  sin,
  sqrt,
  sub,
  type Cx,
} from './complex';

const close = (a: Cx, b: Cx, digits = 10) => {
  expect(a.re).toBeCloseTo(b.re, digits);
  expect(a.im).toBeCloseTo(b.im, digits);
};

describe('Grundrechenarten und Funktionen', () => {
  it('i² = -1, Eulersche Identität', () => {
    close(mul(cx(0, 1), cx(0, 1)), cx(-1));
    close(exp(cx(0, Math.PI)), cx(-1));
  });

  it('Hauptwert von Wurzel und Logarithmus', () => {
    close(sqrt(cx(-1)), cx(0, 1));
    close(ln(cx(-1)), cx(0, Math.PI));
    close(sqrt(cx(-4, 0)), cx(0, 2));
  });

  it('sin(i) = i sinh(1)', () => {
    close(sin(cx(0, 1)), cx(0, Math.sinh(1)));
  });

  it('ganzzahlige Potenzen exakt, gebrochene über den Hauptzweig', () => {
    close(pow(cx(1, 1), cx(4)), cx(-4, 0));
    close(pow(cx(2), cx(-2)), cx(0.25));
    close(pow(cx(-8), cx(1 / 3)), cx(1, Math.sqrt(3)), 9);
  });
});

describe('Ausdrücke', () => {
  it('wertet z^2+1 bei z = i zu 0 aus', () => {
    close(compileComplex('z^2+1')(cx(0, 1)), cx(0));
  });

  it('kennt i, e, pi und implizite Multiplikation', () => {
    close(compileComplex('2z+i')(cx(1, 1)), cx(2, 3));
    close(compileComplex('e^(i*pi)')(cx(0)), cx(-1));
  });

  it('Joukowski z + 1/z bildet den Einheitskreis auf die reelle Achse ab', () => {
    const f = compileComplex('z+1/z');
    for (const angle of [0.3, 1.2, 2.5, 4]) {
      const w = f(cx(Math.cos(angle), Math.sin(angle)));
      expect(w.im).toBeCloseTo(0, 12);
      expect(w.re).toBeCloseTo(2 * Math.cos(angle), 12);
    }
  });

  it('z^3 verdreifacht Winkel und kubiert den Betrag', () => {
    const w = compileComplex('z^3')(cx(Math.cos(0.4) * 2, Math.sin(0.4) * 2));
    expect(abs(w)).toBeCloseTo(8, 10);
    expect(arg(w)).toBeCloseTo(1.2, 10);
  });

  it('re, im, conj, arg und abs', () => {
    close(compileComplex('conj(z)')(cx(1, 2)), cx(1, -2));
    close(compileComplex('re(z)+im(z)')(cx(3, 4)), cx(7));
    close(compileComplex('abs(z)')(cx(3, 4)), cx(5));
  });

  it('Fehler und unbekannte Namen', () => {
    expect(() => compileComplex('z+')).toThrow(ParseError);
    expect(() => compileComplex('x+1')).toThrow(/Unbekannter Name/);
    expect(() => compileComplex('foo(z)')).toThrow(ParseError);
  });
});

describe('Holomorphie', () => {
  function cauchyRiemannDefect(f: (z: Cx) => Cx, z: Cx): number {
    const h = 1e-6;
    const dx = sub(f(cx(z.re + h, z.im)), f(cx(z.re - h, z.im)));
    const dy = sub(f(cx(z.re, z.im + h)), f(cx(z.re, z.im - h)));
    // Holomorph heißt f_y = i f_x.
    const rotated = mul(cx(0, 1), dx);
    return abs(sub(dy, rotated)) / (2 * h);
  }

  it('z², exp und sin erfüllen die Cauchy-Riemann-Gleichungen, conj nicht', () => {
    const z = cx(0.7, -0.4);
    for (const source of ['z^2', 'exp(z)', 'sin(z)', '(z^2-1)/(z^2+1)']) {
      expect(cauchyRiemannDefect(compileComplex(source), z)).toBeLessThan(1e-4);
    }
    expect(cauchyRiemannDefect(compileComplex('conj(z)'), z)).toBeGreaterThan(1);
  });
});

describe('Farbe', () => {
  it('der Farbton hängt am Argument, ungültige Werte werden grau', () => {
    const red = domainColor(cx(1));
    const cyan = domainColor(cx(-1));
    expect(red[0]).toBeGreaterThan(red[2]);
    expect(cyan[2]).toBeGreaterThan(cyan[0]);
    expect(domainColor(cx(NaN, NaN))).toEqual([128, 128, 128]);
  });
});
