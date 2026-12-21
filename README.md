# Applets

Interactive scientific simulations, mathematical visualizations, educational applets and browser-based tools.

Live at **https://applets.erikskopp.de**. The site is in German, the source code and this documentation are in English.

## What it is

A static platform for small interactive programs that run entirely in the browser: no backend, no database, no accounts, no tracking. It is not limited to one subject. The categories are mathematics, physics, chemistry, computer science, cryptography, astronomy, games and logic, and general tools. A category stays empty until a real, working applet exists for it.

## Architecture

- [Astro](https://astro.build) generates static pages, TypeScript everywhere, plain CSS with custom properties for light and dark mode.
- Every applet lives in its own folder, `src/applets/<category>/<slug>/`, and gets the URL `/<category>/<slug>/`.
- Each applet separates three layers: pure computation (no DOM, unit tested), simulation state and time stepping, and the user interface with its drawing code.
- The start page, the category pages, the search and the sitemap are built from the applet metadata, nothing has to be registered by hand.
- Formulas are rendered at build time with KaTeX. There are no runtime requests to third parties.
- GitHub Actions run the checks for every pull request and deploy `main` to GitHub Pages.

```
src/
  applets/<category>/<slug>/   one applet: meta, computation, simulation, view, ui, page body
  components/                  shared Astro components (header, cards, formulas)
  data/                        category list and applet discovery
  layouts/                     page shell
  lib/                         shared helpers (canvas, plots, theme, expression parser, applet kit)
  pages/                       routes
  styles/global.css            design system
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
npm run dev        # http://localhost:4321
npm test           # unit tests (Vitest)
npm run verify     # format check, type check, tests, production build
npm run preview    # serve the production build
```

## Adding an applet

1. Create `src/applets/<category>/<slug>/`. The category must be one of the ids in `src/data/categories.ts`.
2. Add `meta.ts` exporting `meta` (German title and description, tags, an SVG icon, the release date).
3. Put the computation into a module without DOM access and write tests for it next to it, including known limits and conservation laws.
4. Add `Applet.astro` with the markup, the explanation and a `<script>` that wires the user interface.
5. Run `npm run verify`. The card, the category page, the search entry and the sitemap entry appear on their own.

The pendulum in `src/applets/physik/pendel` is the reference for a hand-built page. New applets
should use the shared kit: `src/components/Frame.astro` for the layout and `src/lib/kit.ts`,
`src/lib/plot.ts` in the script (see for example `src/applets/chemie/chemische-oszillationen`).
Links to the matching Studium articles go into the `studium` field of `meta.ts`. Only link to pages
that exist and answer with 200.

## Linux desktop (Flatpak)

The desktop application uses the existing static Astro build in a minimal Tauri shell. All
simulation logic remains in TypeScript. The Flatpak sandbox has no network access; links to
external websites are marked unavailable in the desktop edition.

The Flatpak workflow builds an x86_64 bundle on pull requests, manual runs and version tags.
Download the CI artifact for testing, or get `Applets-x86_64.flatpak` from GitHub Releases after a
version tag has been built successfully. No AppImage is distributed.

Install Flatpak and set up Flathub for the GNOME runtime if needed, then install the bundle:

```bash
flatpak remote-add --user --if-not-exists flathub https://flathub.org/repo/flathub.flatpakrepo
flatpak install --user ./Applets-x86_64.flatpak
flatpak run de.erikskopp.applets
```

The initial installation may download the runtime. After installation, the app does not need an
internet connection. It does not require a separate Node.js or Rust installation.

## Deployment

`main` is built and published by `.github/workflows/deploy.yml`. Pull requests run `.github/workflows/ci.yml`. The custom domain is set in the repository's Pages settings and in `public/CNAME`.

## License

MIT, see [LICENSE](LICENSE).
