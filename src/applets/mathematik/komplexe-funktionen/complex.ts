/** Komplexe Zahlen und die Auswertung von Ausdrücken in z. Nichts in dieser Datei greift auf das DOM zu. */

import { ParseError, check, parse, type Node } from '../../../lib/expression';

export interface Cx {
  re: number;
  im: number;
}

export const cx = (re: number, im = 0): Cx => ({ re, im });
export const add = (a: Cx, b: Cx): Cx => cx(a.re + b.re, a.im + b.im);
export const sub = (a: Cx, b: Cx): Cx => cx(a.re - b.re, a.im - b.im);
export const mul = (a: Cx, b: Cx): Cx => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
export const abs = (a: Cx): number => Math.hypot(a.re, a.im);
export const arg = (a: Cx): number => Math.atan2(a.im, a.re);
export const conj = (a: Cx): Cx => cx(a.re, -a.im);
export const neg = (a: Cx): Cx => cx(-a.re, -a.im);

export function div(a: Cx, b: Cx): Cx {
  const d = b.re * b.re + b.im * b.im;
  if (d === 0) return cx(NaN, NaN);
  return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
}

export const exp = (a: Cx): Cx =>
  cx(Math.exp(a.re) * Math.cos(a.im), Math.exp(a.re) * Math.sin(a.im));
export const ln = (a: Cx): Cx => cx(Math.log(abs(a)), arg(a));
export const sqrt = (a: Cx): Cx => {
  const r = Math.sqrt(abs(a));
  return cx(r * Math.cos(arg(a) / 2), r * Math.sin(arg(a) / 2));
};
export const sin = (a: Cx): Cx =>
  cx(Math.sin(a.re) * Math.cosh(a.im), Math.cos(a.re) * Math.sinh(a.im));
export const cos = (a: Cx): Cx =>
  cx(Math.cos(a.re) * Math.cosh(a.im), -Math.sin(a.re) * Math.sinh(a.im));
export const sinh = (a: Cx): Cx =>
  cx(Math.sinh(a.re) * Math.cos(a.im), Math.cosh(a.re) * Math.sin(a.im));
export const cosh = (a: Cx): Cx =>
  cx(Math.cosh(a.re) * Math.cos(a.im), Math.sinh(a.re) * Math.sin(a.im));
export const tan = (a: Cx): Cx => div(sin(a), cos(a));
export const tanh = (a: Cx): Cx => div(sinh(a), cosh(a));

/** Potenz: ganzzahlige Exponenten exakt durch Multiplikation, sonst über die Hauptzweige exp(w ln z). */
export function pow(a: Cx, b: Cx): Cx {
  if (b.im === 0 && Number.isInteger(b.re) && Math.abs(b.re) <= 64) {
    let result = cx(1);
    for (let i = 0; i < Math.abs(b.re); i += 1) result = mul(result, a);
    return b.re < 0 ? div(cx(1), result) : result;
  }
  if (a.re === 0 && a.im === 0) return b.re > 0 ? cx(0) : cx(NaN, NaN);
  return exp(mul(b, ln(a)));
}

const FUNCTIONS: Record<string, (z: Cx) => Cx> = {
  exp,
  ln,
  sqrt,
  sin,
  cos,
  tan,
  sinh,
  cosh,
  tanh,
  conj,
  abs: (z) => cx(abs(z)),
  re: (z) => cx(z.re),
  im: (z) => cx(z.im),
  arg: (z) => cx(arg(z)),
};

export const COMPLEX_FUNCTION_NAMES = Object.keys(FUNCTIONS);

export function evaluate(node: Node, z: Cx): Cx {
  switch (node.type) {
    case 'number':
      return cx(node.value);
    case 'name':
      if (node.name === 'z') return z;
      if (node.name === 'i') return cx(0, 1);
      if (node.name === 'pi') return cx(Math.PI);
      if (node.name === 'e') return cx(Math.E);
      return cx(NaN, NaN);
    case 'unary':
      return neg(evaluate(node.arg, z));
    case 'binary': {
      const left = evaluate(node.left, z);
      const right = evaluate(node.right, z);
      if (node.op === '+') return add(left, right);
      if (node.op === '-') return sub(left, right);
      if (node.op === '*') return mul(left, right);
      if (node.op === '/') return div(left, right);
      return pow(left, right);
    }
    case 'call': {
      const fn = Object.hasOwn(FUNCTIONS, node.name) ? FUNCTIONS[node.name] : undefined;
      return fn ? fn(evaluate(node.arg, z)) : cx(NaN, NaN);
    }
  }
}

/** Übersetzt einen Text in eine Funktion f(z). Wirft ParseError bei Fehlern. */
export function compileComplex(source: string): (z: Cx) => Cx {
  const tree = parse(source);
  check(tree, ['z', 'i'], COMPLEX_FUNCTION_NAMES);
  return (z) => evaluate(tree, z);
}

export { ParseError };

export const isFinite2 = (a: Cx): boolean => Number.isFinite(a.re) && Number.isFinite(a.im);

/** Farbe für die Gebietsfärbung: Farbton gleich Argument, Helligkeit mit Konturen bei Potenzen von 2 des Betrags. */
export function domainColor(w: Cx): [number, number, number] {
  if (!isFinite2(w)) return [128, 128, 128];
  const modulus = abs(w);
  const hue = (((arg(w) / (2 * Math.PI)) % 1) + 1) % 1;
  const level = Math.log2(Math.max(modulus, 1e-300));
  const fraction = level - Math.floor(level);
  const lightness = 0.28 + 0.5 * (1 - 1 / (1 + modulus ** 0.6)) * 0.9 + 0.12 * fraction;
  return hslToRgb(hue, 0.9, Math.min(0.9, Math.max(0.1, lightness)));
}

export function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const k = (n: number) => (n + h * 12) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [Math.round(255 * f(0)), Math.round(255 * f(8)), Math.round(255 * f(4))];
}
