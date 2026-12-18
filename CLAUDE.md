# Applets

See [AGENTS.md](AGENTS.md) for the layout, commands and rules. They apply here unchanged.

Additional notes for working in this repository:

- The reference implementation for new applets is `src/applets/physik/pendel`. Mirror its file split.
- The DNS record for `applets.erikskopp.de` already exists. Never change DNS settings.
- `public/CNAME` must stay, it names the custom domain.
- Run `npm run verify` before pushing and wait for the `verify` check on the pull request before
  merging, the repository has no branch protection.
