import { fitCanvas, observeSize, type CanvasSurface } from './canvas';
import { formatNumber } from './format';
import { cssColor, onThemeChange } from './theme';

function query<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Missing element ${selector}`);
  return element;
}

export interface SliderOptions {
  id: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}

export interface SliderHandle {
  get: () => number;
  set: (value: number) => void;
}

export interface SelectOptions {
  id: string;
  label: string;
  options: readonly { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}

/** Builds the controls of an applet with the same markup and classes as `Field.astro`. */
export class Controls {
  constructor(private readonly container: HTMLElement) {}

  slider(options: SliderOptions): SliderHandle {
    const field = document.createElement('div');
    field.className = 'field';
    field.dataset.field = options.id;
    const id = `field-${options.id}`;
    field.innerHTML = `<div class="field-head"><label for="${id}-range"></label><span class="unit"></span></div>
      <div class="field-row"><input id="${id}-range" type="range" /><input id="${id}-number" type="number" /></div>`;
    query<HTMLElement>(field, 'label').textContent = options.label;
    query<HTMLElement>(field, '.unit').textContent = options.unit;
    const range = query<HTMLInputElement>(field, 'input[type="range"]');
    const number = query<HTMLInputElement>(field, 'input[type="number"]');
    for (const input of [range, number]) {
      input.min = String(options.min);
      input.max = String(options.max);
      input.step = String(options.step);
      input.value = String(options.value);
    }
    number.setAttribute('aria-label', `${options.label} in ${options.unit}, genauer Wert`);
    range.setAttribute('aria-label', options.label);
    let current = options.value;
    const write = (value: number, source?: HTMLInputElement) => {
      current = Math.min(options.max, Math.max(options.min, value));
      if (source !== range) range.value = String(current);
      if (source !== number) number.value = String(current);
    };
    range.addEventListener('input', () => {
      write(Number(range.value), range);
      options.onChange(current);
    });
    number.addEventListener('input', () => {
      if (number.value === '' || Number.isNaN(Number(number.value))) return;
      write(Number(number.value), number);
      options.onChange(current);
    });
    number.addEventListener('change', () => {
      write(Number(number.value));
      options.onChange(current);
    });
    this.container.append(field);
    return {
      get: () => current,
      set: (value) => {
        write(value);
      },
    };
  }

  select(options: SelectOptions): { get: () => string; set: (value: string) => void } {
    const field = document.createElement('div');
    field.className = 'field';
    const id = `select-${options.id}`;
    field.innerHTML = `<div class="field-head"><label for="${id}"></label></div><select id="${id}"></select>`;
    query<HTMLElement>(field, 'label').textContent = options.label;
    const select = query<HTMLSelectElement>(field, 'select');
    for (const option of options.options) {
      const element = document.createElement('option');
      element.value = option.value;
      element.textContent = option.label;
      select.append(element);
    }
    select.value = options.value;
    select.addEventListener('change', () => options.onChange(select.value));
    this.container.append(field);
    return {
      get: () => select.value,
      set: (value) => {
        select.value = value;
      },
    };
  }

  text(options: {
    id: string;
    label: string;
    value: string;
    placeholder?: string;
    onChange: (value: string) => void;
  }) {
    const field = document.createElement('div');
    field.className = 'field';
    const id = `text-${options.id}`;
    field.innerHTML = `<div class="field-head"><label for="${id}"></label></div><input id="${id}" type="text" autocomplete="off" spellcheck="false" /><p class="hint" role="alert" hidden></p>`;
    query<HTMLElement>(field, 'label').textContent = options.label;
    const input = query<HTMLInputElement>(field, 'input');
    input.value = options.value;
    if (options.placeholder) input.placeholder = options.placeholder;
    const message = query<HTMLElement>(field, '.hint');
    input.addEventListener('input', () => options.onChange(input.value));
    this.container.append(field);
    return {
      get: () => input.value,
      set: (value: string) => {
        input.value = value;
      },
      error: (text: string | null) => {
        message.hidden = text === null;
        message.textContent = text ?? '';
        input.setAttribute('aria-invalid', text === null ? 'false' : 'true');
      },
    };
  }

  checkbox(label: string, checked: boolean, onChange: (checked: boolean) => void) {
    const wrapper = document.createElement('label');
    wrapper.className = 'checkbox';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = checked;
    wrapper.append(input, document.createTextNode(` ${label}`));
    input.addEventListener('change', () => onChange(input.checked));
    this.container.append(wrapper);
    return { get: () => input.checked, set: (value: boolean) => (input.checked = value) };
  }

  buttons(items: readonly { label: string; primary?: boolean; onClick: () => void }[]) {
    const row = document.createElement('div');
    row.className = 'button-row';
    const elements = items.map((item) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = item.primary ? 'button primary' : 'button';
      button.textContent = item.label;
      button.addEventListener('click', item.onClick);
      row.append(button);
      return button;
    });
    this.container.append(row);
    return elements;
  }

  hint(text: string): HTMLElement {
    const paragraph = document.createElement('p');
    paragraph.className = 'hint';
    paragraph.textContent = text;
    this.container.append(paragraph);
    return paragraph;
  }
}

/** Creates the readout list and returns a setter that only touches the DOM when the text changes. */
export function createReadouts(
  container: HTMLElement,
  items: readonly { id: string; label: string }[],
): (id: string, text: string) => void {
  const list = document.createElement('dl');
  list.className = 'readouts';
  const targets = new Map<string, HTMLElement>();
  for (const item of items) {
    const box = document.createElement('div');
    box.className = 'readout';
    const term = document.createElement('dt');
    term.textContent = item.label;
    const value = document.createElement('dd');
    value.textContent = '–';
    box.append(term, value);
    list.append(box);
    targets.set(item.id, value);
  }
  container.append(list);
  return (id, text) => {
    const target = targets.get(id);
    if (target && target.textContent !== text) target.textContent = text;
  };
}

export interface Palette {
  text: string;
  muted: string;
  grid: string;
  axis: string;
  surface: string;
  a: string;
  b: string;
  c: string;
  d: string;
}

export function readPalette(): Palette {
  return {
    text: cssColor('--text'),
    muted: cssColor('--muted'),
    grid: cssColor('--plot-grid'),
    axis: cssColor('--plot-axis'),
    surface: cssColor('--surface-2'),
    a: cssColor('--plot-a'),
    b: cssColor('--plot-b'),
    c: cssColor('--plot-c'),
    d: cssColor('--plot-d'),
  };
}

export interface KitApi {
  root: HTMLElement;
  controls: Controls;
  setReadout: (id: string, text: string) => void;
  palette: () => Palette;
  /** Fits `[data-canvas="<id>"]` to its size and returns the drawing surface. */
  surface: (id: string) => CanvasSurface;
  canvas: (id: string) => HTMLCanvasElement;
  /** Calls `draw` now, on resize of any canvas and when the theme changes. */
  render: (draw: () => void) => () => void;
}

/** Wires up an applet that follows the layout of `Frame.astro`. */
export function mountKit(
  root: HTMLElement,
  readoutItems: readonly { id: string; label: string }[] = [],
): KitApi {
  const controls = new Controls(query<HTMLElement>(root, '[data-controls]'));
  const readoutHost = root.querySelector<HTMLElement>('[data-readouts]');
  const setReadout = readoutHost ? createReadouts(readoutHost, readoutItems) : () => undefined;
  let palette = readPalette();
  const canvases = Array.from(root.querySelectorAll<HTMLCanvasElement>('[data-canvas]'));
  return {
    root,
    controls,
    setReadout,
    palette: () => palette,
    canvas: (id) => query<HTMLCanvasElement>(root, `[data-canvas="${id}"]`),
    surface: (id) => fitCanvas(query<HTMLCanvasElement>(root, `[data-canvas="${id}"]`)),
    render: (draw) => {
      const redraw = () => draw();
      const stops = canvases.map((canvas) => observeSize(canvas, redraw));
      const stopTheme = onThemeChange(() => {
        palette = readPalette();
        redraw();
      });
      redraw();
      return () => {
        stops.forEach((stop) => stop());
        stopTheme();
      };
    },
  };
}

/** Starts an animation loop that calls `step(seconds)` with the elapsed time, at most 0.1 s per frame. */
export function createLoop(step: (seconds: number) => void) {
  let handle = 0;
  let running = false;
  let last = 0;
  const frame = (now: number) => {
    if (!running) return;
    step(Math.min(0.1, (now - last) / 1000));
    last = now;
    handle = requestAnimationFrame(frame);
  };
  return {
    get running() {
      return running;
    },
    start() {
      if (running) return;
      running = true;
      last = performance.now();
      handle = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(handle);
    },
  };
}

export const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export { formatNumber };
