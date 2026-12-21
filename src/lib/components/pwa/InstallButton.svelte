<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import { promptInstall, pwa } from '../../pwa/pwa.svelte';

  let dialog: HTMLDialogElement;

  function install() {
    if (pwa.install === 'prompt') void promptInstall();
    else dialog.showModal();
  }
</script>

{#if pwa.install}
  <Button variant="outline" onclick={install}>Labor installieren</Button>
{/if}

<dialog class="install-help" bind:this={dialog} aria-labelledby="install-title">
  <h2 id="install-title">Labor installieren</h2>
  {#if pwa.install === 'ios'}
    <ol>
      <li>Tippe in der Browserleiste auf <strong>Teilen</strong> (Quadrat mit Pfeil).</li>
      <li>Wähle <strong>Zum Home-Bildschirm</strong>.</li>
      <li>Bestätige mit <strong>Hinzufügen</strong>.</li>
    </ol>
  {:else}
    <p>
      Wähle in Safari im Menü <strong>Ablage</strong> den Punkt
      <strong>Zum Dock hinzufügen</strong>.
    </p>
  {/if}
  <Button onclick={() => dialog.close()}>Schließen</Button>
</dialog>
