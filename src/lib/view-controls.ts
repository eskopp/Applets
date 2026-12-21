import { HOME, pan, zoomAt, type View } from './view';

/** Space the axis labels take, so that dragging follows the pointer. */
const AXIS_WIDTH = 68;
const AXIS_HEIGHT = 50;

const views = new WeakMap<HTMLCanvasElement, View>();

export function setView(canvas: HTMLCanvasElement, view: View): void {
  views.set(canvas, view);
  canvas.dispatchEvent(new Event('viewchange'));
}

export const getView = (canvas: HTMLCanvasElement) => views.get(canvas) ?? HOME;

/** The view of a diagram. The first call makes the canvas react to mouse, touch and keys. */
export function viewOf(canvas: HTMLCanvasElement): View {
  // Some applets move their diagram themselves.
  if (canvas.dataset.ownView !== undefined) return HOME;
  if (canvas.dataset.pannable === undefined) attach(canvas);
  return getView(canvas);
}

function attach(canvas: HTMLCanvasElement): void {
  canvas.dataset.pannable = '';
  canvas.tabIndex = 0;
  canvas.title = 'Ziehen verschiebt, Strg + Mausrad zoomt, Doppelklick setzt zurück';
  const change = (next: (view: View) => View) => setView(canvas, next(getView(canvas)));
  const width = () => Math.max(1, canvas.clientWidth - AXIS_WIDTH);
  const height = () => Math.max(1, canvas.clientHeight - AXIS_HEIGHT);

  let last: { x: number; y: number } | null = null;
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    last = { x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!last) return;
    const right = (event.clientX - last.x) / width();
    const down = (event.clientY - last.y) / height();
    last = { x: event.clientX, y: event.clientY };
    change((view) => pan(view, right, down));
  });
  for (const type of ['pointerup', 'pointercancel'] as const) {
    canvas.addEventListener(type, () => (last = null));
  }

  // Without Ctrl the wheel keeps scrolling the page. Pinching on a trackpad sends Ctrl too.
  canvas.addEventListener(
    'wheel',
    (event) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const box = canvas.getBoundingClientRect();
      const x = (event.clientX - box.left - (AXIS_WIDTH - 14)) / width();
      const y = (event.clientY - box.top - 12) / height();
      change((view) => zoomAt(view, Math.exp(-event.deltaY * 0.002), x, y));
    },
    { passive: false },
  );
  canvas.addEventListener('dblclick', () => setView(canvas, HOME));

  const keys: Record<string, (view: View) => View> = {
    ArrowLeft: (view) => pan(view, 0.1, 0),
    ArrowRight: (view) => pan(view, -0.1, 0),
    ArrowUp: (view) => pan(view, 0, 0.1),
    ArrowDown: (view) => pan(view, 0, -0.1),
    '+': (view) => zoomAt(view, 1.25),
    '-': (view) => zoomAt(view, 0.8),
    '0': () => HOME,
  };
  canvas.addEventListener('keydown', (event) => {
    const action = keys[event.key];
    if (!action || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    change(action);
  });
}
