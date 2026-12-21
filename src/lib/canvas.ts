export interface CanvasSurface {
  ctx: CanvasRenderingContext2D;
  /** CSS pixel size of the drawing area. */
  width: number;
  height: number;
}

/**
 * Keeps a canvas sharp on high-DPI screens: the backing store follows the CSS size times the
 * device pixel ratio, and drawing code works in CSS pixels.
 */
export function fitCanvas(canvas: HTMLCanvasElement): CanvasSurface {
  const ratio = Math.max(1, window.devicePixelRatio || 1);
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width));
  const height = Math.max(1, Math.round(rect.height));
  const pixelWidth = Math.round(width * ratio);
  const pixelHeight = Math.round(height * ratio);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is not available');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { ctx, width, height };
}

/** Calls `callback` when the canvas changes its size or the user moves its diagram. Returns a function that stops observing. */
export function observeSize(canvas: HTMLCanvasElement, callback: () => void): () => void {
  const observer = new ResizeObserver(callback);
  observer.observe(canvas);
  canvas.addEventListener('viewchange', callback);
  return () => {
    observer.disconnect();
    canvas.removeEventListener('viewchange', callback);
  };
}
