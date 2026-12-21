import { collectDiagrams, collectReadouts, collectSettings, type Entry } from './collect';
import { jpegPdf, paginate, type JpegPage } from './pdf';

export type ReportType = 'pdf' | 'png' | 'jpg';

/** A4 at 150 dpi. */
const WIDTH = 1240;
const PAGE_HEIGHT = 1754;
const MARGIN = 60;
const INNER = WIDTH - 2 * MARGIN;
const COLUMN = INNER / 2;
const FONT = 'system-ui, sans-serif';

interface Block {
  height: number;
  draw: (ctx: CanvasRenderingContext2D, top: number) => void;
}

const line = (
  value: string,
  size: number,
  height: number,
  color = '#111111',
  weight = 400,
): Block => ({
  height,
  draw: (ctx, top) => {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.fillText(value, MARGIN, top, INNER);
  },
});

const heading = (value: string): Block => line(value, 26, 48, '#111111', 600);

/** Label and value in two columns, row by row so that a page can break in between. */
function table(entries: readonly Entry[]): Block[] {
  const rows: Block[] = [];
  for (let i = 0; i < entries.length; i += 2) {
    const pair = entries.slice(i, i + 2);
    rows.push({
      height: 58,
      draw: (ctx, top) => {
        pair.forEach((entry, column) => {
          const x = MARGIN + column * COLUMN;
          ctx.fillStyle = '#666666';
          ctx.font = `400 18px ${FONT}`;
          ctx.fillText(entry.label, x, top, COLUMN - 20);
          ctx.fillStyle = '#111111';
          ctx.font = `400 22px ${FONT}`;
          ctx.fillText(entry.value, x, top + 24, COLUMN - 20);
        });
      },
    });
  }
  return rows;
}

function diagramBlocks(root: HTMLElement): Block[] {
  return collectDiagrams(root).map(({ title, canvas, legend }) => {
    const scale = Math.min(INNER / canvas.width, 1200 / canvas.height);
    const width = canvas.width * scale;
    const height = canvas.height * scale;
    const background = getComputedStyle(canvas).backgroundColor;
    // Copied now, the applet keeps drawing into the original.
    const copy = document.createElement('canvas');
    copy.width = canvas.width;
    copy.height = canvas.height;
    copy.getContext('2d')?.drawImage(canvas, 0, 0);
    return {
      height: 48 + height + legend.length * 30 + 36,
      draw: (ctx, top) => {
        heading(title).draw(ctx, top);
        ctx.fillStyle = background;
        ctx.fillRect(MARGIN, top + 48, width, height);
        ctx.drawImage(copy, MARGIN, top + 48, width, height);
        legend.forEach((item, index) => {
          const y = top + 48 + height + 12 + index * 30;
          ctx.fillStyle = item.color;
          ctx.fillRect(MARGIN, y + 7, 32, 6);
          ctx.fillStyle = '#111111';
          ctx.font = `400 18px ${FONT}`;
          ctx.fillText(item.label, MARGIN + 44, y);
        });
      },
    };
  });
}

function buildBlocks(root: HTMLElement, title: string): Block[] {
  const settings = collectSettings(root);
  const readouts = collectReadouts(root);
  const date = new Date().toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
  const blocks = [
    line(title, 40, 56, '#111111', 600),
    line(`${date} · ${location.origin}${location.pathname}`, 18, 48, '#666666'),
  ];
  if (settings.length) blocks.push(heading('Einstellungen'), ...table(settings));
  if (readouts.length) blocks.push(heading('Messwerte'), ...table(readouts));
  return [...blocks, ...diagramBlocks(root)];
}

function render(blocks: readonly Block[], height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, WIDTH, height);
  ctx.textBaseline = 'top';
  let top = MARGIN;
  for (const block of blocks) {
    block.draw(ctx, top);
    top += block.height;
  }
  return canvas;
}

const toBlob = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No image'))), type, 0.92),
  );

async function pdf(blocks: readonly Block[]): Promise<Blob> {
  const pages: JpegPage[] = [];
  const heights = blocks.map((block) => block.height);
  for (const indices of paginate(heights, PAGE_HEIGHT - 2 * MARGIN)) {
    const canvas = render(
      indices.map((index) => blocks[index]!),
      PAGE_HEIGHT,
    );
    const jpeg = new Uint8Array(await (await toBlob(canvas, 'image/jpeg')).arrayBuffer());
    pages.push({ jpeg, width: WIDTH, height: PAGE_HEIGHT });
  }
  return new Blob([jpegPdf(pages) as BlobPart], { type: 'application/pdf' });
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/** Draws in the light theme, whatever is on screen, so that the result can be printed. */
async function inLightTheme<T>(action: () => T): Promise<T> {
  const html = document.documentElement;
  const theme = html.dataset.theme;
  if (theme === 'light') return action();
  html.dataset.theme = 'light';
  // The applets redraw when they notice the change.
  await nextFrame();
  await nextFrame();
  try {
    return action();
  } finally {
    html.dataset.theme = theme;
  }
}

/** Saves settings, readouts and all diagrams of an applet as one file. */
export async function downloadReport(
  root: HTMLElement,
  title: string,
  name: string,
  type: ReportType,
): Promise<void> {
  const blocks = await inLightTheme(() => buildBlocks(root, title));
  const height = blocks.reduce((sum, block) => sum + block.height, 2 * MARGIN);
  const blob =
    type === 'pdf'
      ? await pdf(blocks)
      : await toBlob(
          render(blocks, Math.ceil(height)),
          type === 'png' ? 'image/png' : 'image/jpeg',
        );
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${name}.${type}`;
  link.click();
  URL.revokeObjectURL(link.href);
}
