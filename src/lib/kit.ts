import { flushSync, mount, type Component } from 'svelte';
import ButtonRow from './components/controls/ButtonRow.svelte';
import CheckboxField from './components/controls/CheckboxField.svelte';
import Readouts from './components/controls/Readouts.svelte';
import SelectField from './components/controls/SelectField.svelte';
import SliderField from './components/controls/SliderField.svelte';
import TextField from './components/controls/TextField.svelte';
import { reactive } from './state.svelte';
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

export interface SelectHandle {
  get: () => string;
  set: (value: string) => void;
  setOptions: (options: SelectOptions['options'], selected: string) => void;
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

/** Builds the controls of an applet from the Svelte components in `components/controls`. */
export class Controls {
  constructor(private readonly container: HTMLElement) {}

  private add<Props extends Record<string, unknown>>(component: Component<Props>, props: Props) {
    mount(component, { target: this.container, props });
    flushSync();
  }

  slider({ value, ...options }: SliderOptions): SliderHandle {
    const field = reactive({ value, text: String(value) });
    this.add(SliderField, { ...options, field });
    return {
      get: () => field.value,
      set: (next) => {
        field.value = Math.min(options.max, Math.max(options.min, next));
        field.text = String(field.value);
        flushSync();
      },
    };
  }

  select({ id, label, options, value, onChange }: SelectOptions): SelectHandle {
    const field = reactive({ value, options });
    this.add(SelectField, { id, label, field, onChange });
    return {
      get: () => field.value,
      set: (next) => {
        field.value = next;
        flushSync();
      },
      setOptions: (next, selected) => {
        field.options = next;
        flushSync();
        field.value = selected;
        flushSync();
      },
    };
  }

  text({
    value,
    ...options
  }: {
    id: string;
    label: string;
    value: string;
    placeholder?: string;
    onChange: (value: string) => void;
  }) {
    const field = reactive({ value, error: null as string | null });
    this.add(TextField, { ...options, field });
    return {
      get: () => field.value,
      set: (next: string) => {
        field.value = next;
        flushSync();
      },
      error: (text: string | null) => {
        field.error = text;
      },
    };
  }

  checkbox(label: string, checked: boolean, onChange: (checked: boolean) => void) {
    const field = reactive({ checked });
    this.add(CheckboxField, { label, field, onChange });
    return {
      get: () => field.checked,
      set: (next: boolean) => {
        field.checked = next;
        flushSync();
      },
    };
  }

  buttons(items: readonly { label: string; primary?: boolean; onClick: () => void }[]) {
    this.add(ButtonRow, { items });
    return Array.from(this.container.lastElementChild?.querySelectorAll('button') ?? []);
  }

  hint(text: string): HTMLElement {
    const paragraph = document.createElement('p');
    paragraph.className = 'hint';
    paragraph.textContent = text;
    this.container.append(paragraph);
    return paragraph;
  }
}

/** Creates the readout list and returns its setter. */
export function createReadouts(
  container: HTMLElement,
  items: readonly { id: string; label: string }[],
): (id: string, text: string) => void {
  const values = reactive<Record<string, string>>({});
  mount(Readouts, { target: container, props: { items, values } });
  return (id, text) => {
    values[id] = text;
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

/** Wires up an applet that follows the layout of `Frame.svelte`. */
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
