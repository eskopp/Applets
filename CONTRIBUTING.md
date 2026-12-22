# Contributing

New applets, fixes and ideas are welcome, from any subject. You do not have to write code: an
[idea or a bug report](https://github.com/eskopp/Applets/issues/new/choose) helps too. Issues may be
written in German or English. The site is in German, code and technical documentation are English.

## Getting started

You need Node.js 22.23.4 or newer. Fork the repository, then:

```bash
git clone https://github.com/<your-name>/Applets.git
cd Applets
npm ci
npm run dev          # http://localhost:5173
git switch -c my-applet
```

## A new applet

Open an issue first, so that nobody builds the same thing twice.

The easiest start is to copy an existing applet, for example
`src/applets/chemie/chemische-oszillationen`, to `src/applets/<category>/<slug>/` and replace its
content. The steps are in the README under "Adding an applet", the layout and the shared helpers in
[AGENTS.md](AGENTS.md). Add your name to `authors` in `meta.ts` if you want to be credited on the
page.

The categories are listed in `src/data/categories.ts`. If your subject is missing, say so in the
issue.

## Rules

- It works offline: no requests to other servers, no CDN, no tracking, no accounts.
- Computation lives in its own module without DOM access and has unit tests.
- The page explains the model, gives sources for formulas and names the limits.
- Text, pictures and code are your own or under a license that allows publishing them under MIT.
  Name the source.
- Controls have labels and work with the keyboard. Animations start paused if the visitor prefers
  reduced motion. Light and dark mode both work.
- If an AI wrote parts of it, you are still responsible: read it and check the results.

## Pull request

Run `npm run format` and `npm run verify`, push your branch and open a pull request. One applet or
one fix per pull request. A maintainer reads every change before it is merged, because contributed
code runs in every visitor's browser.

By contributing you agree to publish your contribution under the [MIT license](LICENSE).
