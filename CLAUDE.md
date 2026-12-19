# Applets

See [AGENTS.md](AGENTS.md) for the layout, commands and rules. They apply here unchanged.

Additional notes for working in this repository:

- The reference implementation for new applets is `src/applets/physik/pendel`. Mirror its file split.
- All application logic is TypeScript. There is no Rust or WebAssembly in this repository. An earlier
  detour through Rust and WebAssembly (pull request #4) was reverted on purpose. The tag
  `typescript-reference` marks the last version before it, the history stays as it is.
- The DNS record for `applets.erikskopp.de` already exists. Never change DNS settings.
- `public/CNAME` must stay, it names the custom domain.
- In `.astro` attributes a backslash is processed (`\t` becomes a tab). Pass TeX with `String.raw`.
- Run `npm run verify` before pushing and wait for the `verify` check on the pull request before
  merging, the repository has no branch protection.
