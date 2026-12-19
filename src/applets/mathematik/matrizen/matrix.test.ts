import { describe, expect, it } from 'vitest';
import {
  IDENTITY,
  apply,
  determinant,
  eigen,
  imageArea,
  inverse,
  multiply,
  rank,
  rotation,
  trace,
  type Matrix,
} from './matrix';

const close = (a: Matrix, b: Matrix) => {
  for (let i = 0; i < 2; i += 1)
    for (let j = 0; j < 2; j += 1) expect(a[i]![j]).toBeCloseTo(b[i]![j]!, 10);
};

const A: Matrix = [
  [2, 1],
  [1, 3],
];
const B: Matrix = [
  [1, 2],
  [0, 1],
];

describe('Rechenregeln', () => {
  it('Determinante, Spur, Produkt', () => {
    expect(determinant(A)).toBe(5);
    expect(trace(A)).toBe(5);
    expect(multiply(A, B)).toEqual([
      [2, 5],
      [1, 5],
    ]);
  });

  it('die Matrixmultiplikation ist nicht kommutativ, det(AB) = det A det B', () => {
    expect(multiply(A, B)).not.toEqual(multiply(B, A));
    expect(determinant(multiply(A, B))).toBeCloseTo(determinant(A) * determinant(B), 12);
  });

  it('A mal A⁻¹ ist die Einheitsmatrix, singuläre Matrizen haben keine Inverse', () => {
    close(multiply(A, inverse(A)!), IDENTITY);
    expect(
      inverse([
        [1, 2],
        [2, 4],
      ]),
    ).toBeNull();
  });

  it('Rang', () => {
    expect(rank(A)).toBe(2);
    expect(
      rank([
        [1, 2],
        [2, 4],
      ]),
    ).toBe(1);
    expect(
      rank([
        [0, 0],
        [0, 0],
      ]),
    ).toBe(0);
  });

  it('der Flächenfaktor ist der Betrag der Determinante', () => {
    expect(imageArea(A)).toBeCloseTo(5, 12);
    expect(
      imageArea([
        [1, 2],
        [3, 4],
      ]),
    ).toBeCloseTo(2, 12);
    expect(imageArea(rotation(40))).toBeCloseTo(1, 12);
  });
});

describe('Eigenwerte', () => {
  it('A v = λ v für beide Eigenpaare', () => {
    const result = eigen(A);
    expect(result.kind).toBe('reell');
    result.vectors.forEach((v, index) => {
      const lambda = result.values[index]!;
      const image = apply(A, v);
      expect(image[0]).toBeCloseTo(lambda * v[0], 10);
      expect(image[1]).toBeCloseTo(lambda * v[1], 10);
    });
  });

  it('symmetrische Matrix: orthogonale Eigenvektoren', () => {
    const result = eigen([
      [2, 1],
      [1, 2],
    ]);
    expect(result.values[0]).toBeCloseTo(1, 12);
    expect(result.values[1]).toBeCloseTo(3, 12);
    const [u, v] = result.vectors as [[number, number], [number, number]];
    expect(u[0] * v[0] + u[1] * v[1]).toBeCloseTo(0, 12);
  });

  it('Drehung hat komplexe Eigenwerte cos ± i sin', () => {
    const result = eigen(rotation(30));
    expect(result.kind).toBe('komplex');
    expect(result.values[0]).toBeCloseTo(Math.cos(Math.PI / 6), 12);
    expect(result.imaginary).toBeCloseTo(Math.sin(Math.PI / 6), 12);
    expect(result.vectors).toHaveLength(0);
  });

  it('Scherung: Doppelwert 1 mit nur einem Eigenvektor', () => {
    const result = eigen([
      [1, 1],
      [0, 1],
    ]);
    expect(result.values).toEqual([1, 1]);
    expect(result.independent).toBe(1);
    expect(result.vectors[0]![1]).toBeCloseTo(0, 12);
  });

  it('Einheitsmatrix hat zwei unabhängige Eigenvektoren', () => {
    expect(eigen(IDENTITY).independent).toBe(2);
  });

  it('Spur ist die Summe und Determinante das Produkt der Eigenwerte', () => {
    const result = eigen([
      [4, 1],
      [2, 3],
    ]);
    expect(result.values[0]! + result.values[1]!).toBeCloseTo(7, 12);
    expect(result.values[0]! * result.values[1]!).toBeCloseTo(10, 12);
  });
});
