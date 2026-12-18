import { describe, expect, it } from 'vitest';
import { niceTicks, symmetricRange } from './chart';

describe('niceTicks', () => {
  it('rounds to 1, 2 or 5 times a power of ten', () => {
    expect(niceTicks(0, 10, 5)).toEqual([0, 2, 4, 6, 8, 10]);
    expect(niceTicks(-50, 50, 5)).toEqual([-40, -20, 0, 20, 40]);
    const small = niceTicks(0, 0.3, 3);
    expect(small).toHaveLength(4);
    small.forEach((tick, index) => expect(tick).toBeCloseTo(index * 0.1, 10));
  });

  it('stays inside the range and handles an empty span', () => {
    const ticks = niceTicks(3.2, 17.9, 5);
    expect(Math.min(...ticks)).toBeGreaterThanOrEqual(3.2);
    expect(Math.max(...ticks)).toBeLessThanOrEqual(17.9);
    expect(niceTicks(4, 4)).toEqual([4]);
  });
});

describe('symmetricRange', () => {
  it('leaves room above the largest magnitude and never collapses', () => {
    const [low, high] = symmetricRange(50, 5);
    expect(high).toBeCloseTo(56, 10);
    expect(low).toBeCloseTo(-56, 10);
    expect(symmetricRange(0, 5)[1]).toBeCloseTo(5.6, 10);
  });
});
