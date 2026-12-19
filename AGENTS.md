# Working on Applets

Applets is a static site (Astro, TypeScript, no backend) with interactive applets, simulations and
tools. The public site is German, source code and technical documentation are English. The site is
published at https://applets.erikskopp.de through GitHub Pages.

## Commands

```bash
npm ci               # install
npm run dev          # local site at http://localhost:4321
npm run verify       # format check, type check, unit tests and build, same as CI
npm run format       # Prettier on every file, run before committing
```

## Layout

- `src/applets/<category>/<slug>/` is one applet. The folder names are the URL: `/<category>/<slug>/`.
  - `meta.ts` exports `meta`: title, description, category, tags, icon, date. Texts are German.
  - `physics.ts` or `logic.ts` holds pure computation without DOM access, with `*.test.ts` next to it.
  - `simulation.ts` holds state and time stepping, still without DOM access.
  - `view.ts` draws on canvases, `ui.ts` connects the controls, `Applet.astro` is the markup and text.
- `src/data/categories.ts` lists the categories. `src/data/applets.ts` finds applets by glob.
- `src/components` (`Field` for a slider with number input, `Tex` for KaTeX, cards, header), `src/layouts`,
  `src/styles/global.css` and `src/lib` (`canvas`, `chart`, `theme`, `format`) are shared. Reuse them.
- `src/pages` has the routes. Applet pages need no route of their own.

## Rules

- Keep computation, UI and drawing apart. Physics and math modules never touch `document`.
- TypeScript is the only application language: all computation, drawing and UI. No second
  implementation in another language and no hand-written parallel JavaScript. Generated build
  output is fine.
- No backend, database, accounts, tracking or third-party runtime requests. Fonts are system fonts,
  formulas are rendered at build time with KaTeX.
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
