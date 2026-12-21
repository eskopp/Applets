<script lang="ts">
  import { version } from '$app/env';
  import { Button } from '#lib/components/ui/button/index.js';
  import { applyUpdate, pwa } from '../pwa/pwa.svelte';

  const year = new Date().getFullYear();
</script>

<footer class="site-footer">
  <div class="wrap">
    <span>© {year} Labor, Quelltext unter MIT-Lizenz</span>
    <span class="app-status">
      Version {version}{pwa.offlineReady ? ' · Offline verfügbar' : ''}
      {#if pwa.update}
        <Button variant="link" size="sm" onclick={applyUpdate}>Jetzt aktualisieren</Button>
      {/if}
    </span>
    <nav class="footer-links" aria-label="Weitere Seiten">
      <a href="https://github.com/eskopp/Applets">Quelltext auf GitHub</a>
      <a href="/datenschutz/">Datenschutz</a>
    </nav>
  </div>
</footer>
