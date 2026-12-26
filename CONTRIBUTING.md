# Contributing to EcoPaw

Target this fork’s `main` branch. Show how the change affects one shopping, inventory or meal flow. Include a mobile screenshot for a UI change and a short description of one failure path.

## Branch and pull request

1. Start from the latest `main`. Use a short-lived `type/slug` branch with lowercase letters, digits and hyphens. Keep each pull request focused on one change.
2. Use `type(scope): summary` for commits and the PR title. The scope is optional. Add `!` before the colon for breaking changes. Limit the title to 72 characters. Put motivation, test results and gaps in the body.
3. Update the [changelog](CHANGELOG.md) for user-facing changes. Once checks pass, choose **Squash and merge** and confirm the final subject matches the PR title.

| Example | Value |
| --- | --- |
| Branch | `fix/pantry-reload` |
| Subject | `fix(pantry): keep sample items after a reload` |

Use one of `feat` · `fix` · `docs` · `refactor` · `test` · `perf` · `ci` · `build` · `chore` · `style` · `revert`.

[Contribution checks](.github/workflows/contributions.yml) validate human PR titles and same-repository branch names. Direct pushes to `main` get warnings only. On the first run after merging a human PR, cleanup only removes a matching branch in this repository if it is unprotected, unchanged and unused by other open PRs.

## Verification

Use Node.js 24 in the project root. Test storage changes by reloading a demo session with sample items. Keep receipts, credentials and browser storage out of the diff and screenshots.

```sh
npm ci --no-audit --no-fund
npm run lint
npm run typecheck
TZ=Australia/Sydney npm test -- --maxWorkers=2
npm run build
npm run build:cloudflare
```

[Upstream sync](.github/workflows/sync-upstream.yml) and [Cloudflare deployment](docs/development/DEPLOYMENT.md) are separate. A successful local build does not confirm a deployment.

## Releases

Tag a tested `main` commit as `vX.Y.Z`. Bump patch for fixes, minor for compatible features and major for breaking changes. Use [GitHub Releases](https://github.com/jialePi/pet/releases) to generate [categorized notes](.github/release.yml). Add migration steps and known limitations. Keep published tags immutable. Use `snapshot/YYYY-MM-DD` only for historical snapshots.
