<script lang="ts">
  import { version } from '$app/env';
  import { onMount, type Snippet } from 'svelte';
  import 'katex/dist/katex.min.css';
  import '../app.css';
  import UpdateNotice from '#lib/components/pwa/UpdateNotice.svelte';
  import SiteFooter from '#lib/components/SiteFooter.svelte';
  import SiteHeader from '#lib/components/SiteHeader.svelte';

  import { startPwa } from '#lib/pwa/pwa.svelte.ts';

  let { children }: { children: Snippet } = $props();

  onMount(startPwa);
</script>

<svelte:head>
  <meta name="app-version" content={version} />
</svelte:head>

<a class="skip-link" href="#inhalt">Zum Inhalt springen</a>
<div class="page">
  <SiteHeader />
  <main id="inhalt">
    {@render children()}
  </main>
  <SiteFooter />
</div>
<UpdateNotice />
