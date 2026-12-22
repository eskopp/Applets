<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { Button } from '#lib/components/ui/button/index.js';
  import InstallButton from '#lib/components/pwa/InstallButton.svelte';
  import { Input } from '#lib/components/ui/input/index.js';
  import { categories } from '../../data/categories';
  import { initSearch } from '../search';
  import { currentTheme, setTheme } from '../theme';

  const toggleTheme = () => setTheme(currentTheme() === 'dark' ? 'light' : 'dark');

  onMount(initSearch);
</script>

<header class="site-header">
  <div class="wrap">
    <a class="brand" href="/" aria-label="Labor, zur Startseite"> Labor </a>
    <span class="family">
      <a href="https://studium.erikskopp.de/">Studium</a>
      <a href="https://skripte.erikskopp.de/">Skripte</a>
    </span>
    <form class="header-search" role="search" action="/" method="get" data-search-form>
      <label class="visually-hidden" for="site-search"> Applets suchen </label>
      <Input
        id="site-search"
        name="q"
        type="search"
        placeholder="Suchen (Taste /)"
        autocomplete="off"
        data-search-input
      />
    </form>
    <InstallButton />
    <Button variant="ghost" size="icon" onclick={toggleTheme} aria-label="Design wechseln">
      <svg
        class="dark:hidden"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4"></circle>
        <path
          d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"
          stroke-linecap="round"
        ></path>
      </svg>
      <svg
        class="hidden dark:block"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        aria-hidden="true"
      >
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" stroke-linejoin="round"></path>
      </svg>
    </Button>
  </div>
  <nav class="category-bar" aria-label="Kategorien">
    <div class="wrap">
      {#each categories as category (category.id)}
        <a
          class="category-link"
          href={`/${category.id}/`}
          aria-current={page.params.category === category.id ? 'page' : undefined}
        >
          {category.title}
        </a>
      {/each}
    </div>
  </nav>
</header>
