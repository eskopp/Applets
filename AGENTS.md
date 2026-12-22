# Working on Labor

Labor is a static site (SvelteKit, TypeScript, Tailwind CSS, shadcn-svelte, no backend) with interactive applets, simulations and
tools. The public site is German, source code and technical documentation are English. The site is
published at https://labor.erikskopp.de through GitHub Pages.

## Commands

```bash
npm ci               # install
npm run dev          # local site at http://localhost:5173
npm run verify       # format check, type check, unit tests and build, same as CI
npm run format       # Prettier on every file, run before committing
```

## Layout

- `src/applets/<category>/<slug>/` is one applet. The folder names are the URL: `/<category>/<slug>/`.
  - `meta.ts` exports `meta`: title, description, category, tags, icon, date. Texts are German.
  - `physics.ts` or `logic.ts` holds pure computation without DOM access, with `*.test.ts` next to it.
  - `simulation.ts` holds state and time stepping, still without DOM access.
  - `view.ts` draws on canvases, `ui.ts` connects the controls, `Applet.svelte` is the markup and text.
  - The pendulum and the heavy top use their own markup, all other applets use `Frame.svelte`.
- `src/data/categories.ts` lists the categories. `src/data/applets.ts` finds applets by glob.
- `src/lib` is shared (`canvas`, `chart`, `theme`, `format`), `src/lib/components` holds the Svelte
  components and `src/app.css` the theme. Reuse them.
- `src/lib/components/ui` is code from [shadcn-svelte](https://shadcn-svelte.com), added with
  `npx shadcn-svelte@latest add <name>`. It is not formatted by Prettier. The slider has one local
  change, the `thumbLabel` prop.
- Shared applet kit (use it for new applets, it removes most boilerplate):
  - `src/lib/components/Frame.svelte` renders the layout: canvases (`canvases` prop, one panel
    each), a readout panel, a controls panel and the explanation as its children.
  - `src/lib/kit.ts`: `mountKit(root, readouts)` returns the controls builder (`slider`, `select`,
    `checkbox`, `text`, `buttons`, `hint`), `setReadout`, the theme `palette`, `surface(id)` for a
    canvas, `render(draw)` (redraws on resize and theme change) and `createLoop` for animations.
    The controls are the components in `src/lib/components/controls`.
  - `src/lib/plot.ts`: `Plot` draws axes, grid, curves, dots and labels in data coordinates.
  - Every canvas gets PNG and JPG download. Diagrams drawn with `Plot` or `drawChart` can also be
    moved and zoomed (`src/lib/view.ts`). A diagram with its own gestures opts out with
    `data-own-view` on the canvas.
  - "Alles speichern" (`src/lib/report`) builds PDF, PNG and JPG from the controls, the readouts and
    the canvases it finds in the page, so a new applet needs nothing for it.
  - `src/lib/expression.ts`: a safe expression parser (no `eval`) for functions of x, parameters
    and, via `check` with extra names, for complex expressions.
  - `src/lib/ode.ts` (`rk4Step`) and `src/lib/math.ts` for numerics.
- `src/routes` has the pages. Applet pages need no route of their own. The site is prerendered with
  `adapter-static` into `dist` for GitHub Pages, so nothing may need a server.
- Links reload the whole page (`data-sveltekit-reload` in `src/app.html`), because applets do not
  clean up their loops and listeners. Do not remove it without adding that cleanup.
- Formulas are written as `<Tex tex={t`...`} />`. `tex-preprocess.js` renders them at build time, so
  the argument must be a literal.

## Rules

- Keep computation, UI and drawing apart. Physics and math modules never touch `document`.
- TypeScript is the only application language: all computation, drawing and UI. No second
  implementation in another language and no hand-written parallel JavaScript. Generated build
  output is fine.
- No backend, database, accounts, tracking or third-party runtime requests. Fonts are system fonts,
  formulas are rendered at build time with KaTeX.
- Physical and mathematical models state their limits in the explanation text (`Grenzen`), name
  units and formulas, and list what the tests verify (`Was überprüft wurde`).
- Never fill a category with invented or non-working applets. An empty category stays empty.
- Every applet needs unit tests for its computation, including known limits and conservation laws.
- Accessibility: labelled controls, keyboard operation, visible focus, `prefers-reduced-motion`
  respected (start paused), colors from the CSS variables so both themes work.
- Comments only for non-obvious reasons, never for what a line does.
- Format with Prettier before every commit. `npm run verify` must pass.
- Commit messages and pull request descriptions carry no `Co-Authored-By` trailer and no
  "Generated with" footer.
- Changes go through pull requests. Merge with squash after CI is green, the PR title becomes the
  commit title.

## Offline mode

- The site is a PWA, see the README. Everything an applet needs must be part of the build or of
  `public/`: no requests to other origins and no data fetched from a server at runtime.
- Do not add `skipWaiting` to the install step: a new version waits until the user confirms.

## Relationship to Studium

Two independent sites share a division of labour. Neither repository builds, fetches or syncs
anything from the other.

- `eskopp/Studium` (https://studium.erikskopp.de) is the textbook. Small didactic applets live
  **inside its articles**: one idea per applet, compact, no interruption of the reading flow. Typical
  examples: changing the parameters of a function, a simple vector picture, forces, a tiny pendulum,
  a single orbital shape, a simple chemical equilibrium.
- `eskopp/Labor` (this repository) holds the **large, self-contained simulations** with their own
  page: many-body problems, gyroscopes, numerical solutions of differential equations, quantum
  simulations, three-dimensional orbitals, molecular dynamics, complex reaction simulations, virtual
  experiments. This platform is independent of the study programme and may cover other topics too.
- Decide by complexity and didactic use. If it needs more than a screen of controls, long running
  numerics, 3D or its own explanation, it belongs here. Do not duplicate a complex simulation in
  Studium, link to it instead.
- Links go both ways, always as absolute HTTPS URLs to the exact article or applet, never to a start
  page, never relative across repositories, never to content that does not exist yet.
  - Here: the optional `studium` list in `meta.ts` (`{ title, url }`) renders the box "Grundlagen im
    Studium" below the applet. `src/data/applets.ts` rejects urls that are not on the Studium origin.
  - In Studium: a sentence with a link in the article that fits the applet.
- Check every link against the live page before merging. A link that returns anything but 200 must
  not be merged.

- Shared look: `src/family.css` is the same file in the Studium, Skripte and Labor repositories. Colours and font change there; copy the file to the other two by hand.
