/** Saves the canvas as an image, on its background color, which JPG needs. */
export function downloadCanvas(
  canvas: HTMLCanvasElement,
  name: string,
  type: 'png' | 'jpeg',
): void {
  const copy = document.createElement('canvas');
  copy.width = canvas.width;
  copy.height = canvas.height;
  const ctx = copy.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = getComputedStyle(canvas).backgroundColor;
  ctx.fillRect(0, 0, copy.width, copy.height);
  ctx.drawImage(canvas, 0, 0);
  copy.toBlob(
    (blob) => {
      if (!blob) return;
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `${name}.${type === 'jpeg' ? 'jpg' : 'png'}`;
      link.click();
      URL.revokeObjectURL(link.href);
    },
    `image/${type}`,
    0.95,
  );
}
