<script lang="ts">
  import Seo from '#lib/components/Seo.svelte';
</script>

<Seo title="Datenschutz" description="Hinweise zum Datenschutz auf applets.erikskopp.de." />

<div class="wrap">
  <header class="page-head">
    <h1>Datenschutz</h1>
  </header>
  <div class="prose" style="margin-top: 0">
    <p>
      Diese Website ist statisch. Sie hat kein Backend, keine Benutzerkonten und keine Datenbank,
      und sie setzt keine Cookies. Eingaben in den Applets bleiben im Browser und werden nicht
      übertragen.
    </p>
    <p>
      Die Seite wird über GitHub Pages ausgeliefert. Beim Abruf verarbeitet GitHub technische
      Zugriffsdaten wie die IP-Adresse. Mehr dazu steht in der Datenschutzerklärung von GitHub:
      <a href="https://docs.github.com/site-policy/privacy-policies/github-privacy-statement">
        docs.github.com/site-policy/privacy-policies/github-privacy-statement
      </a>
      .
    </p>
    <p>
      Damit das Labor ohne Internet läuft, legt ein Service Worker die Dateien der Seite im Cache
      des Browsers ab. Diese Dateien verlassen dein Gerät nicht.
    </p>
    <p>
      Im lokalen Speicher des Browsers wird nur die Wahl zwischen hellem und dunklem Design gemerkt.
      Diese Information verlässt dein Gerät nicht.
    </p>
  </div>
</div>
