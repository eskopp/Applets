import { describe, expect, it } from 'vitest';
import { STUDIUM_ORIGIN } from '../lib/applet-types';
import { applets } from './applets';

describe('cross links to Studium', () => {
  it('are absolute https urls on the textbook site and point to an article', () => {
    for (const applet of applets) {
      for (const link of applet.studium ?? []) {
        expect(link.url.startsWith(STUDIUM_ORIGIN)).toBe(true);
        expect(link.url).not.toBe(STUDIUM_ORIGIN);
        expect(link.title.length).toBeGreaterThan(0);
      }
    }
  });

  it('are not relative links', () => {
    for (const applet of applets) {
      for (const link of applet.studium ?? []) expect(link.url).toMatch(/^https:\/\//);
    }
  });
});
