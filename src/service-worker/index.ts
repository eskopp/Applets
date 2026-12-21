import { version } from '$app/env';
import { assets, immutable, prerendered } from '$app/manifest';
import { self } from '$app/service-worker';
import { assertSameBuild, cacheName, outdatedCaches } from '../lib/pwa/cache';

const absolute = (path: string) => (path.startsWith('/') ? path : `/${path}`);

const builtFiles = immutable.map(({ path }) => absolute(path));
const pages = [...prerendered.map(({ path }) => absolute(path)), '/404.html'];
// GitHub Pages keeps these two to itself or they are only meant for crawlers.
const staticFiles = assets
  .map(({ path }) => absolute(path))
  .filter((path) => path !== '/CNAME' && path !== '/robots.txt');

async function download(): Promise<void> {
  const cache = await caches.open(cacheName(version));
  const known = new Set(builtFiles);
  try {
    await Promise.all(
      [...builtFiles, ...staticFiles, ...pages].map(async (path) => {
        const response = await fetch(path, { cache: 'reload' });
        if (!response.ok) throw new Error(`${path}: ${response.status}`);
        if (path.endsWith('/') || path.endsWith('.html')) {
          assertSameBuild(path, await response.clone().text(), version, known);
        }
        await cache.put(path, response);
      }),
    );
  } catch (error) {
    // A half filled cache must never be used. The previous worker and its cache stay in charge.
    await caches.delete(cacheName(version));
    throw error;
  }
}

async function activate(): Promise<void> {
  const names = await caches.keys();
  await Promise.all(outdatedCaches(names, version).map((name) => caches.delete(name)));
  await self.clients.claim();
}

async function respond(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const cache = await caches.open(cacheName(version));
  const match = (path: string) => cache.match(path, { ignoreVary: true });

  const cached = await match(url.pathname);
  if (cached) return cached;
  if (request.mode !== 'navigate') return fetch(request);
  if (!url.pathname.endsWith('/') && (await match(`${url.pathname}/`))) {
    return Response.redirect(`${url.pathname}/${url.search}`, 301);
  }
  try {
    return await fetch(request);
  } catch {
    return (await match('/404.html')) ?? Response.error();
  }
}

self.addEventListener('install', (event) => event.waitUntil(download()));
self.addEventListener('activate', (event) => event.waitUntil(activate()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(respond(request));
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') void self.skipWaiting();
  if (event.data === 'VERSION') event.ports[0]?.postMessage(version);
});
