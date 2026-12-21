import { describe, expect, it } from 'vitest';
import { jpegPdf, paginate } from './pdf';

describe('paginate', () => {
  it('fills pages without cutting a block', () => {
    expect(paginate([40, 40, 40, 100, 10], 100)).toEqual([[0, 1], [2], [3], [4]]);
  });
});

describe('jpegPdf', () => {
  it('writes a cross reference table that points at the objects', () => {
    const jpeg = new Uint8Array([255, 216, 255, 217]);
    const pdf = jpegPdf([
      { jpeg, width: 1, height: 1 },
      { jpeg, width: 1, height: 1 },
    ]);
    const text = Array.from(pdf, (byte) => String.fromCharCode(byte)).join('');
    const xref = Number(text.match(/startxref\n(\d+)/)?.[1]);
    expect(text.slice(xref, xref + 4)).toBe('xref');
    const offsets = [...text.matchAll(/^(\d{10}) 00000 n $/gm)].map((match) => Number(match[1]));
    expect(offsets).toHaveLength(8);
    offsets.forEach((offset, index) => {
      expect(text.startsWith(`${index + 1} 0 obj`, offset)).toBe(true);
    });
    expect(text).toContain('/Count 2');
  });
});
