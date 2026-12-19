import { describe, expect, it } from 'vitest';
import { completeEllipticK, toDegrees, toRadians } from './math';

describe('completeEllipticK', () => {
  it('equals pi / 2 for k = 0', () => {
    expect(Math.abs(completeEllipticK(0) - Math.PI / 2)).toBeLessThan(1e-14);
  });

  it('matches tabulated values', () => {
    // Abramowitz and Stegun, table 17.1, given for the parameter m = k^2.
    expect(Math.abs(completeEllipticK(Math.sqrt(0.5)) - 1.8540746773013719)).toBeLessThan(1e-12);
    expect(Math.abs(completeEllipticK(Math.sqrt(0.9)) - 2.5780921133481733)).toBeLessThan(1e-12);
  });

  it('diverges at k = 1 and rejects invalid moduli', () => {
    expect(completeEllipticK(1)).toBe(Infinity);
    expect(() => completeEllipticK(1.1)).toThrow(RangeError);
    expect(() => completeEllipticK(-0.1)).toThrow(RangeError);
    expect(() => completeEllipticK(Number.NaN)).toThrow(RangeError);
  });
});

describe('angle conversions', () => {
  it('round trip', () => {
    expect(Math.abs(toRadians(180) - Math.PI)).toBeLessThan(1e-15);
    expect(Math.abs(toDegrees(Math.PI / 2) - 90)).toBeLessThan(1e-13);
    expect(Math.abs(toDegrees(toRadians(37.5)) - 37.5)).toBeLessThan(1e-13);
  });
});
