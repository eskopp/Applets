<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import { applyUpdate, postpone, pwa } from '../../pwa/pwa.svelte';
</script>

<div role="status">
  {#if pwa.replaced}
    <div class="update-notice">
      <strong>Neue Version aktiv</strong>
      <p>Diese Seite zeigt noch den alten Stand. Lade sie neu, wenn es passt.</p>
      <div class="button-row">
        <Button onclick={() => location.reload()}>Neu laden</Button>
      </div>
    </div>
  {:else if pwa.update && !pwa.postponed}
    <div class="update-notice">
      <strong>Neue Version verfügbar</strong>
      <p>Eine Aktualisierung des virtuellen Labors steht bereit.</p>
      <div class="button-row">
        <Button onclick={applyUpdate}>Jetzt aktualisieren</Button>
        <Button variant="outline" onclick={postpone}>Später</Button>
      </div>
    </div>
  {/if}
</div>
