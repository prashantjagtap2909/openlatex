# Governance

OpenLaTeX is maintained by its contributors under the MIT license.
This document records how decisions are made so the project stays
predictable as it grows.

## Maintainers

- Day-to-day maintainers review issues and pull requests, merge code,
  and cut releases.
- A maintainer is anyone with merge access to the main branch who has
  a track record of accepted contributions.
- New maintainers are added by consensus of existing maintainers.

## Decision making

- Small changes (bug fixes, docs, small features) are merged after
  review and green CI (`lint`, `typecheck`, `test`, `build`).
- Larger architectural changes (new compile engines, storage format,
  dependency additions) start as a GitHub issue describing the proposal
  before a pull request is written.
- Disagreements are resolved by discussion; if consensus isn't reached,
  a maintainer makes the final call and records the reasoning in the PR.

## Non-negotiables

These define the project and are not up for removal by a single PR:

1. **Frontend-only.** No server processing of documents, no accounts,
   no telemetry by default. Documents never leave the user's browser.
2. **No homepage/paywall.** The app opens straight into the editor.
3. **MIT licensed.** Code and templates remain under the MIT license.

## Releases

- Versions follow SemVer. Release notes go in [CHANGELOG.md](CHANGELOG.md).
- `main` is always buildable; releases are cut from tagged commits.
