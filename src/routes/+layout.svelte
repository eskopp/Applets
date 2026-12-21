<script lang="ts">
  import type { Snippet } from 'svelte';
  import 'katex/dist/katex.min.css';
  import '../app.css';
  import SiteFooter from '#lib/components/SiteFooter.svelte';
  import SiteHeader from '#lib/components/SiteHeader.svelte';

  let { children }: { children: Snippet } = $props();
</script>

<a class="skip-link" href="#inhalt">Zum Inhalt springen</a>
<div class="page">
  <SiteHeader />
  <main id="inhalt">
    {@render children()}
  </main>
  <SiteFooter />
</div>
