/** How far the user moved and zoomed a diagram, relative to the range the applet asks for. */
export interface View {
  zoom: number;
  /** Shift of the center in units of the unzoomed span. */
  dx: number;
  dy: number;
}

export interface Range {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export const HOME: View = { zoom: 1, dx: 0, dy: 0 };
const MIN_ZOOM = 0.25;
const MAX_ZOOM = 16;

export function applyView(range: Range, { zoom, dx, dy }: View): Range {
  if (zoom === 1 && dx === 0 && dy === 0) return range;
  const axis = (min: number, max: number, shift: number) => {
    const center = (min + max) / 2 + shift * (max - min);
    const half = (max - min) / 2 / zoom;
    return [center - half, center + half] as const;
  };
  const [xMin, xMax] = axis(range.xMin, range.xMax, dx);
  const [yMin, yMax] = axis(range.yMin, range.yMax, dy);
  return { xMin, xMax, yMin, yMax };
}

/** Moves the content by the given fractions of the visible width and height, y pointing down. */
export const pan = (view: View, right: number, down: number): View => ({
  zoom: view.zoom,
  dx: view.dx - right / view.zoom,
  dy: view.dy + down / view.zoom,
});

/** Zooms so that the point at the fractions `x`, `y` from the top left stays where it is. */
export function zoomAt(view: View, factor: number, x = 0.5, y = 0.5): View {
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, view.zoom * factor));
  const shift = 1 / view.zoom - 1 / zoom;
  return { zoom, dx: view.dx + (x - 0.5) * shift, dy: view.dy + (0.5 - y) * shift };
}
