# Labor (Applets)

Interactive scientific simulations, mathematical visualizations, educational applets and browser-based tools.

Live at **https://applets.erikskopp.de**. The site is in German, the source code and this documentation are in English.

## What it is

A static platform for small interactive programs that run entirely in the browser: no backend, no database, no accounts, no tracking. It is not limited to one subject. The categories are mathematics, physics, chemistry, computer science, cryptography, astronomy, games and logic, and general tools. A category stays empty until a real, working applet exists for it.

## Architecture

- [SvelteKit](https://svelte.dev/docs/kit) prerenders static pages, TypeScript everywhere, Tailwind CSS and [shadcn-svelte](https://shadcn-svelte.com) for the controls, light and dark mode.
- Every applet lives in its own folder, `src/applets/<category>/<slug>/`, and gets the URL `/<category>/<slug>/`.
- Each applet separates three layers: pure computation (no DOM, unit tested), simulation state and time stepping, and the user interface with its drawing code.
- The start page, the category pages, the search and the sitemap are built from the applet metadata, nothing has to be registered by hand.
- Formulas are rendered at build time with KaTeX. There are no runtime requests to third parties.
- GitHub Actions run the checks for every pull request and deploy `main` to GitHub Pages.

```
src/
  applets/<category>/<slug>/   one applet: meta, computation, simulation, view, ui, page body
  data/                        category list and applet discovery
  lib/                         shared helpers (canvas, plots, theme, expression parser, applet kit)
  lib/components/              Svelte components, ui/ is shadcn-svelte
  routes/                      pages
  app.css                      theme
```

## Applets

| Category   | Applets                                                                                                                                                                                                                                  |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Physik     | Mathematisches Pendel, Schwerer Kreisel, Kardanisch aufgehängter Kreisel, N-Körper-Gravitationssimulation, Doppelpendel und Chaos, Rutherford-Streuung, Freier Kreisel (labile mittlere Achse), Schrödinger-Gleichung in einer Dimension |
| Chemie     | Atomorbitale in 3D, Wasserstoffatom und Spektroskopie, Molekülorbitaldiagramme, Chemische Oszillationen (Brusselator), Molekülschwingungen und IR-Spektroskopie                                                                          |
| Mathematik | Funktionenplotter, Komplexe Funktionen und Abbildungen, Matrizen und lineare Transformationen, Vektorräume und Basen                                                                                                                     |

Each applet has an explanation with formulas, the limits of its model and the list of what its unit tests verify.

## Relationship to Studium

[Studium](https://studium.erikskopp.de) is the textbook of the study programme and contains the small
didactic applets inside its articles. This platform holds the large, self-contained simulations. The
two repositories are independent and link to each other with absolute HTTPS links to existing pages.
An applet lists the matching theory articles in the `studium` field of its `meta.ts`. The rules are in
[AGENTS.md](AGENTS.md).

## Local development

Requires Node.js 22.23.4 or newer.

```bash
npm ci
npm run dev        # http://localhost:5173
npm test           # unit tests (Vitest)
npm run verify     # format check, type check, tests, production build
npm run preview    # serve the production build
```

## Adding an applet

1. Create `src/applets/<category>/<slug>/`. The category must be one of the ids in `src/data/categories.ts`.
2. Add `meta.ts` exporting `meta` (German title and description, tags, an SVG icon, the release date).
3. Put the computation into a module without DOM access and write tests for it next to it, including known limits and conservation laws.
4. Add `Applet.svelte` with the markup, the explanation and an `onMount` that wires the user interface.
5. Run `npm run verify`. The card, the category page, the search entry and the sitemap entry appear on their own.

The pendulum in `src/applets/physik/pendel` is the reference for a hand-built page. New applets
should use the shared kit: `src/lib/components/Frame.svelte` for the layout and `src/lib/kit.ts`,
`src/lib/plot.ts` in the script (see for example `src/applets/chemie/chemische-oszillationen`).
Links to the matching Studium articles go into the `studium` field of `meta.ts`. Only link to pages
that exist and answer with 200.

Contributions from any subject are welcome, see [CONTRIBUTING.md](CONTRIBUTING.md).

## Progressive Web App

The site installs as the app "Labor" and then works without a connection.

**Installing.** Chrome and Edge (Windows, Linux, macOS, Android) show the button "Labor installieren"
once the browser offers installation. On iOS and iPadOS the button explains "Teilen, Zum
Home-Bildschirm", in Safari on macOS "Ablage, Zum Dock hinzufügen". The button is hidden in the
installed app. Firefox on the desktop cannot install web apps, the offline mode still works there.

**Offline.** `src/service-worker/index.ts` downloads every page, script, style sheet, font and icon
of one build into the cache `labor-<version>` and answers from that cache first. A download is all or
nothing: if one file fails, or a page belongs to another build (the CDN can lag behind a
deployment), the cache is dropped and the previous version stays in charge. The footer shows
"Offline verfügbar" when the download is complete. Links to Studium and GitHub need a connection.

**Versions.** The version is `<commit date>-<commit hash>`, set in `vite.config.ts` and shown in the
footer. A build of a dirty checkout gets a timestamp in addition.

**Updates.** The app looks for a new version on start, when the connection returns, when it becomes
visible again and once an hour. A new version downloads in the background and then waits. "Jetzt
aktualisieren" activates it, deletes the old cache and reloads; "Später" hides the notice for this
session, the footer keeps a button. A running simulation is never reloaded without a click. As with
every service worker, a waiting version also takes over once all windows of the app are closed.

**Publishing.** Merging to `main` is all there is to it: `deploy.yml` builds, the file list of the
service worker is generated by the build, and installed apps pick the version up by themselves.
Nobody has to install again. New files in `public/` are included automatically.

**Icons.** `scripts/icons.sh` renders the PNG icons from `public/favicon.svg`.

## Deployment

`main` is built and published by `.github/workflows/deploy.yml`. Pull requests run `.github/workflows/ci.yml`. The custom domain is set in the repository's Pages settings and in `public/CNAME`.

## License

MIT, see [LICENSE](LICENSE).
