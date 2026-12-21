<script lang="ts">
  import { getCategory } from '../../data/categories';
  import type { Applet } from '../applet-types';

  let { applet }: { applet: Applet } = $props();

  const category = $derived(getCategory(applet.category));
  const searchText = $derived(
    [applet.title, applet.description, applet.tags.join(' '), category?.title ?? '']
      .join(' ')
      .toLowerCase(),
  );
</script>

<li data-applet-card data-search={searchText}>
  <a class="applet-card" href={applet.href}>
    <h3 class="card-title">{applet.title}</h3>
    <p class="card-text">{applet.description}</p>
    <span class="card-meta">{[category?.title, ...applet.tags.slice(0, 2)].join(' · ')}</span>
  </a>
</li>
