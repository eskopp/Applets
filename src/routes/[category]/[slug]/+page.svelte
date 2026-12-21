<script lang="ts">
  import Seo from '#lib/components/Seo.svelte';

  let { data } = $props();

  const applet = $derived(data.applet);
  const category = $derived(data.category);
</script>

<Seo title={applet.title} description={applet.description} />

<div class="wrap">
  <header class="page-head">
    <ol class="breadcrumb">
      <li><a href="/">Start</a></li>
      <li><a href="/{category.id}/">{category.title}</a></li>
      <li aria-current="page">{applet.title}</li>
    </ol>
    <h1>{applet.title}</h1>
    <p>{applet.description}</p>
  </header>
  <data.Body />
  {#if applet.studium && applet.studium.length > 0}
    <aside class="note related" aria-labelledby="related-heading">
      <p id="related-heading"><strong>Grundlagen im Studium</strong></p>
      <ul>
        {#each applet.studium as link (link.url)}
          <li><a href={link.url}>{link.title}</a></li>
        {/each}
      </ul>
    </aside>
  {/if}
</div>
