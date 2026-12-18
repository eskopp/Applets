import { describe, expect, it } from 'vitest';
import { formatNumber } from './format';

describe('formatNumber', () => {
  it('uses the German decimal comma and a fixed number of decimals', () => {
    expect(formatNumber(9.81, 2)).toBe('9,81');
    expect(formatNumber(2.5, 3)).toBe('2,500');
    expect(formatNumber(1234.5, 1)).toBe('1.234,5');
  });

  it('shows a minus sign only for values that survive rounding', () => {
    expect(formatNumber(-0.0000001, 3)).toBe('0,000');
    expect(formatNumber(-1.234, 2)).toBe('-1,23');
  });

  it('returns a dash for values that are not finite', () => {
    expect(formatNumber(Number.NaN)).toBe('–');
    expect(formatNumber(Infinity)).toBe('–');
  });
});
