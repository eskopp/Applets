import { dev } from '$app/env';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

declare global {
  interface Window {
    /** Caught in `app.html`, the event can fire before the app has started. */
    installPrompt?: InstallPromptEvent | undefined;
  }
}

const LATER_KEY = 'labor-update-later';
const CHECK_EVERY = 60 * 60 * 1000;

export const pwa = $state({
  offlineReady: false,
  /** Version of a new worker that is completely downloaded and waits for the user. */
  update: null as string | null,
  postponed: false,
  /** Another tab activated a new version, this page still shows the old one. */
  replaced: false,
  /** `prompt` opens the browser dialog, the others only explain the way. */
  install: null as 'prompt' | 'ios' | 'safari' | null,
});

let waiting: ServiceWorker | null = null;
let reloadOnChange = false;

function installMode(): typeof pwa.install {
  const standalone =
    matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return null;
  if (window.installPrompt) return 'prompt';
  const agent = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1)) {
    return 'ios';
  }
  return /Macintosh.*Version\/\d.*Safari/.test(agent) ? 'safari' : null;
}

export async function promptInstall(): Promise<void> {
  await window.installPrompt?.prompt();
  window.installPrompt = undefined;
  pwa.install = installMode();
}

export function applyUpdate(): void {
  reloadOnChange = true;
  waiting?.postMessage('SKIP_WAITING');
}

export function postpone(): void {
  pwa.postponed = true;
  if (pwa.update) sessionStorage.setItem(LATER_KEY, pwa.update);
}

function offer(worker: ServiceWorker): void {
  waiting = worker;
  const channel = new MessageChannel();
  channel.port1.onmessage = (event: MessageEvent<string>) => {
    pwa.update = event.data;
    pwa.postponed = sessionStorage.getItem(LATER_KEY) === event.data;
  };
  worker.postMessage('VERSION', [channel.port2]);
}

async function register(): Promise<void> {
  const container = navigator.serviceWorker;
  let controlled = container.controller !== null;
  container.addEventListener('controllerchange', () => {
    if (reloadOnChange) location.reload();
    else if (controlled) pwa.replaced = true;
    controlled = true;
  });

  const registration = await container.register('/service-worker.js', {
    type: 'module',
    updateViaCache: 'none',
  });
  void container.ready.then(() => (pwa.offlineReady = true));

  const watch = (worker: ServiceWorker) => {
    const check = () => {
      if (worker.state === 'installed' && container.controller) offer(worker);
    };
    worker.addEventListener('statechange', check);
    check();
  };
  if (registration.waiting) watch(registration.waiting);
  if (registration.installing) watch(registration.installing);
  registration.addEventListener('updatefound', () => {
    if (registration.installing) watch(registration.installing);
  });

  // Fails while offline, the next occasion tries again.
  const update = () => void registration.update().catch(() => undefined);
  update();
  addEventListener('online', update);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) update();
  });
  setInterval(update, CHECK_EVERY);
}

export function startPwa(): void {
  pwa.install = installMode();
  addEventListener('installable', () => (pwa.install = installMode()));
  addEventListener('appinstalled', () => (pwa.install = null));
  if (!dev && 'serviceWorker' in navigator) {
    register().catch((error: unknown) => console.warn('Offline mode is not available', error));
  }
}
