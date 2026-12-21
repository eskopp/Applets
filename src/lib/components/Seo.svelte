<script lang="ts">
  import { page } from '$app/state';
  import { SITE } from '../site';

  let { title, description }: { title: string; description: string } = $props();

  const fullTitle = $derived(page.url.pathname === '/' ? title : `${title} | Applets`);
  const canonical = $derived(new URL(page.url.pathname, SITE).href);
</script>

<svelte:head>
  <title>{fullTitle}</title>
  <meta name="description" content={description} />
  <link rel="canonical" href={canonical} />
  <meta property="og:title" content={fullTitle} />
  <meta property="og:description" content={description} />
  <meta property="og:type" content="website" />
  <meta property="og:url" content={canonical} />
</svelte:head>
