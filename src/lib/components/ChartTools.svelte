<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import { downloadCanvas } from '../export-canvas';
  import { HOME, zoomAt } from '../view';
  import { getView, setView } from '../view-controls';

  let { canvas, name }: { canvas: HTMLCanvasElement; name: string } = $props();

  const zoom = (factor: number) => setView(canvas, zoomAt(getView(canvas), factor));
</script>

<div class="chart-tools">
  <span class="chart-zoom">
    <Button variant="outline" size="xs" onclick={() => zoom(1.25)} aria-label="Vergrößern">
      +
    </Button>
    <Button variant="outline" size="xs" onclick={() => zoom(0.8)} aria-label="Verkleinern">
      −
    </Button>
    <Button variant="outline" size="xs" onclick={() => setView(canvas, HOME)}>Zurücksetzen</Button>
  </span>
  <Button variant="ghost" size="xs" onclick={() => downloadCanvas(canvas, name, 'png')}>PNG</Button>
  <Button variant="ghost" size="xs" onclick={() => downloadCanvas(canvas, name, 'jpeg')}>
    JPG
  </Button>
</div>
