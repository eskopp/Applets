import { describe, expect, it } from 'vitest';
import { applyView, HOME, pan, zoomAt } from './view';

const range = { xMin: 0, xMax: 10, yMin: -1, yMax: 1 };
const at = (r: typeof range, x: number, y: number) => ({
  x: r.xMin + x * (r.xMax - r.xMin),
  y: r.yMax - y * (r.yMax - r.yMin),
});

describe('view', () => {
  it('leaves the range alone at home', () => {
    expect(applyView(range, HOME)).toEqual(range);
  });

  it('keeps the dragged point under the pointer', () => {
    const view = zoomAt(HOME, 2);
    const before = at(applyView(range, view), 0.2, 0.3);
    const after = at(applyView(range, pan(view, 0.1, 0.25)), 0.3, 0.55);
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });

  it('keeps the zoom anchor fixed', () => {
    const before = at(applyView(range, HOME), 0.8, 0.1);
    const after = at(applyView(range, zoomAt(HOME, 4, 0.8, 0.1)), 0.8, 0.1);
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });

  it('limits the zoom', () => {
    expect(zoomAt(HOME, 1000).zoom).toBe(16);
    expect(zoomAt(HOME, 0.001).zoom).toBe(0.25);
  });
});
