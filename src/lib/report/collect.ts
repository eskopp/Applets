export interface Entry {
  label: string;
  value: string;
}

export interface Diagram {
  title: string;
  canvas: HTMLCanvasElement;
  legend: { color: string; label: string }[];
}

const text = (element: Element | null | undefined) =>
  (element?.textContent ?? '').replace(/\s+/g, ' ').trim();

/** Reads the controls as the user sees them, hidden ones are left out. */
export function collectSettings(root: HTMLElement): Entry[] {
  const fields = root.querySelectorAll<HTMLElement>('[data-controls] > :is(.field, .checkbox)');
  return Array.from(fields)
    .filter((field) => field.offsetParent !== null)
    .map((field) => {
      if (field.classList.contains('checkbox')) {
        const checked = field.querySelector('[role="checkbox"]')?.getAttribute('aria-checked');
        return { label: text(field), value: checked === 'true' ? 'ja' : 'nein' };
      }
      const label = text(field.querySelector('label'));
      const select = field.querySelector('select');
      if (select) return { label, value: text(select.selectedOptions[0]) };
      const input =
        field.querySelector<HTMLInputElement>('input[type="number"]') ??
        field.querySelector('input');
      const unit = text(field.querySelector('.unit'));
      return { label, value: `${input?.value ?? ''} ${unit}`.trim() };
    });
}

export function collectReadouts(root: HTMLElement): Entry[] {
  return Array.from(root.querySelectorAll('.readout'), (readout) => ({
    label: text(readout.querySelector('dt')),
    value: text(readout.querySelector('dd')),
  }));
}

export function collectDiagrams(root: HTMLElement): Diagram[] {
  return Array.from(root.querySelectorAll('canvas'))
    .filter((canvas) => canvas.offsetParent !== null)
    .map((canvas) => {
      const panel = canvas.closest('.panel');
      return {
        title: text(panel?.querySelector('h2')),
        canvas,
        legend: Array.from(panel?.querySelectorAll('.legend li') ?? [], (item) => {
          const swatch = item.querySelector('i');
          const color = swatch ? getComputedStyle(swatch).backgroundColor : '';
          // Patterned swatches have no background color of their own.
          return {
            color: color === 'rgba(0, 0, 0, 0)' || !color ? '#888888' : color,
            label: text(item),
          };
        }),
      };
    });
}
