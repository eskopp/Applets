export const CACHE_PREFIX = 'labor-';

export const cacheName = (version: string) => `${CACHE_PREFIX}${version}`;

export const outdatedCaches = (names: readonly string[], version: string) =>
  names.filter((name) => name.startsWith(CACHE_PREFIX) && name !== cacheName(version));

/**
 * Throws if a page does not belong to this build. Right after a deployment the CDN of GitHub Pages
 * can still answer with the previous HTML, which would mix two versions in one cache.
 */
export function assertSameBuild(
  path: string,
  html: string,
  version: string,
  assets: ReadonlySet<string>,
): void {
  const found = html.match(/<meta name="app-version" content="([^"]*)"/)?.[1];
  if (found !== undefined && found !== version) {
    throw new Error(`${path} is from version ${found}, expected ${version}`);
  }
  for (const [asset] of html.matchAll(/_app\/immutable\/[^"')\s]+/g)) {
    if (!assets.has(`/${asset}`)) throw new Error(`${path} refers to the unknown file ${asset}`);
  }
}
