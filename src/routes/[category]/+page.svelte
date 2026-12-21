<script lang="ts">
  import AppletCard from '#lib/components/AppletCard.svelte';
  import Seo from '#lib/components/Seo.svelte';
  import { appletsIn } from '../../data/applets';

  let { data } = $props();

  const category = $derived(data.category);
  const items = $derived(appletsIn(category.id));
</script>

<Seo
  title={category.title}
  description="{category.description} Applets der Kategorie {category.title}."
/>

<div class="wrap">
  <header class="page-head">
    <ol class="breadcrumb">
      <li><a href="/">Start</a></li>
      <li aria-current="page">{category.title}</li>
    </ol>
    <h1>{category.title}</h1>
    <p>{category.description}</p>
  </header>
  {#if items.length > 0}
    <ul class="card-grid">
      {#each items as applet (applet.href)}
        <AppletCard {applet} />
      {/each}
    </ul>
  {:else}
    <p class="empty-state">
      In dieser Kategorie gibt es noch keine Applets. <a href="/">Zurück zur Übersicht</a>
    </p>
  {/if}
</div>
