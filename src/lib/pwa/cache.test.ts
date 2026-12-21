import { describe, expect, it } from 'vitest';
import { assertSameBuild, cacheName, outdatedCaches } from './cache';

const assets = new Set(['/_app/immutable/entry/start.abc.js']);
const page = (version: string, file: string) =>
  `<meta name="app-version" content="${version}"/><script>import("../_app/immutable/entry/${file}")</script>`;

describe('outdatedCaches', () => {
  it('removes only other versions of this app', () => {
    const names = [cacheName('1'), cacheName('2'), 'something-else'];
    expect(outdatedCaches(names, '2')).toEqual([cacheName('1')]);
  });
});

describe('assertSameBuild', () => {
  it('accepts a page of this build', () => {
    expect(() => assertSameBuild('/', page('2', 'start.abc.js'), '2', assets)).not.toThrow();
  });

  it('rejects a page of another version', () => {
    expect(() => assertSameBuild('/', page('1', 'start.abc.js'), '2', assets)).toThrow();
  });

  it('rejects a page that refers to a file of another build', () => {
    expect(() => assertSameBuild('/404.html', page('2', 'start.old.js'), '2', assets)).toThrow();
  });
});
