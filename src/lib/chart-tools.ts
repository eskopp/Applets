import { mount } from 'svelte';
import ChartTools from './components/ChartTools.svelte';

/** Puts the toolbar below every drawing area of an applet. */
export function addChartTools(root: HTMLElement, name: string): void {
  root.querySelectorAll('canvas').forEach((canvas, index) => {
    mount(ChartTools, {
      target: canvas.parentElement!,
      anchor: canvas.nextSibling ?? undefined,
      props: { canvas, name: `${name}-${canvas.dataset.canvas ?? index + 1}` },
    });
  });
}
