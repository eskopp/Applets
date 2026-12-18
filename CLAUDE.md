# Applets

See [AGENTS.md](AGENTS.md) for the layout, commands and rules. They apply here unchanged.

Additional notes for working in this repository:

- The reference implementation for new applets is the pendulum: the Rust crate
  `crates/physik-pendel` and the web side in `src/applets/physik/pendel`. Mirror its split.
- The git tag `typescript-reference` marks the last version with the pendulum computed in
  TypeScript, from before the move to Rust and WebAssembly.
- The DNS record for `applets.erikskopp.de` already exists. Never change DNS settings.
- `public/CNAME` must stay, it names the custom domain.
- In `.astro` attributes a backslash is processed (`\t` becomes a tab). Pass TeX with `String.raw`.
- wasm-pack's `wasm-opt` step is switched off in the crate manifests, it needs a network download.
- Run `npm run verify` before pushing and wait for the `verify` check on the pull request before
  merging, the repository has no branch protection.
