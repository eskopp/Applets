<script lang="ts">
  import AppletCard from '#lib/components/AppletCard.svelte';
  import Seo from '#lib/components/Seo.svelte';
  import { applets, appletsIn } from '../data/applets';
  import { categories } from '../data/categories';
</script>

<Seo
  title="Applets: interaktive Simulationen und Werkzeuge"
  description="Interaktive Simulationen, mathematische Visualisierungen, Lernapplets und Werkzeuge für den Browser."
/>

<div class="wrap" data-search-root>
  <section class="intro" aria-labelledby="titel">
    <h1 id="titel">Verstehen durch Ausprobieren</h1>
    <p>
      Interaktive Simulationen, Visualisierungen und Werkzeuge, direkt im Browser. Regler verändern,
      Ergebnisse sehen, Gleichungen nachlesen.
    </p>
  </section>

  <section aria-labelledby="kategorien">
    <h2 class="section-title" id="kategorien">Fachgebiete</h2>
    <div class="category-tiles">
      {#each categories as category (category.id)}
        {@const count = appletsIn(category.id).length}
        <a class="category-tile" href="/{category.id}/">
          <strong>
            {category.title}
            {#if count > 0}<span class="count">{count}</span>{/if}
          </strong>
          <span>
            {category.description}
            {count === 0 ? ' Noch keine Applets.' : ''}
          </span>
        </a>
      {/each}
    </div>
  </section>

  <section aria-labelledby="alle">
    <h2 class="section-title" id="alle">Alle Applets</h2>
    <p class="search-state" role="status" data-search-state></p>
    {#if applets.length > 0}
      <ul class="card-grid">
        {#each applets as applet (applet.href)}
          <AppletCard {applet} />
        {/each}
      </ul>
    {:else}
      <p class="empty-state">Die ersten Applets sind in Arbeit.</p>
    {/if}
  </section>
</div>
