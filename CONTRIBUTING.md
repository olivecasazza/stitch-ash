# Contributing

## PR-driven flow

All changes go through pull requests. Pushing directly to `main` is blocked except for the Flux/GitOps deploy step (not applicable here — all PRs, always).

### Conventional commit prefixes

Every PR title must start with one of these prefixes. The CI bot reads the title, assigns a `semver:*` label, and decides whether to auto-merge.

| Prefix | Semver bump | Auto-merge? |
|--------|-------------|-------------|
| `feat!:` or `BREAKING CHANGE` in body | major | No — human review required |
| `feat:` | minor | Yes, when all checks pass |
| `fix:` | patch | Yes |
| `perf:` | patch | Yes |
| `refactor:` | patch | Yes |
| `revert:` | patch | Yes |
| `chore:` | patch | Yes |
| `docs:` | patch | Yes |
| `test:` | patch | Yes |
| `ci:` | patch | Yes |
| `build:` | patch | Yes |
| `style:` | patch | Yes |
| *(anything else)* | unknown | No — fix the title |

Scope is optional: `fix(checkout): correct cart total` is valid.

### Auto-merge rules

- Auto-merge (squash) is enabled automatically for `semver:patch` and `semver:minor` once all required checks pass.
- `semver:major` and `semver:unknown` require a human to merge manually.
- Add label `do-not-merge` to any PR to block auto-merge regardless of semver label.
- Draft PRs are never auto-merged — mark as ready for review when done.

### Preview URLs

Cloudflare Pages auto-deploys every non-main branch to:

```
https://<sanitised-branch-name>.stitch-ash-web.pages.dev
```

CF Pages sanitises branch names (slashes → hyphens, lowercased). For example:
- `fix/cart-total` → `fix-cart-total.stitch-ash-web.pages.dev`
- `feat/new-hero` → `feat-new-hero.stitch-ash-web.pages.dev`

**Prerequisite**: the Cloudflare Pages project (`stitch-ash-web`) must have GitHub integration with "Automatic branch deployments" enabled. If this isn't set up, `preview-gate` will time out after 5 minutes.

### If your PR is blocked, check

1. **Missing semver label** — does your title start with a recognised prefix? If `semver:unknown` is applied, look for the bot comment explaining what to fix.
2. **Draft status** — convert to "Ready for review" to allow auto-merge.
3. **Failed preview** — `preview-gate` failed; check the CF Pages deployment logs.
4. **Failed typecheck or build** — `pr-checks` failed; run `pnpm typecheck && pnpm build` locally.
5. **`do-not-merge` label** — remove it if added by mistake.

### Before opening a PR

Run the following locally to avoid a red CI build:

```bash
pnpm typecheck && pnpm catalog:test && pnpm build
```

See [docs/DEVELOPING-storefront.md](docs/DEVELOPING-storefront.md) for the full storefront dev lifecycle.

### Updating packages

Renovate's pull requests cannot merge alone, because the checksum in `flake.nix` changes with the lockfile. Do them together:

1. `pnpm update --no-save <package>@<version>`, then `pnpm dedupe`. Two copies of `vue` build fine and then blank every page (2026-12-28).
2. Build the Nix check. It fails and prints the new checksum for `flake.nix`.
3. Build the site, open it in a browser and put something in the cart. Checks passing is not enough.

### Required secrets

| Secret | Purpose |
|--------|---------|
| `CLOUDFLARE_API_TOKEN` | CF Pages deploy (Pages:Edit) |
| `CLOUDFLARE_ACCOUNT_ID` | CF Pages account |

### Branch protection

See [`.github/BRANCH_PROTECTION.md`](.github/BRANCH_PROTECTION.md) for the one-time setup commands (admin only).

Required status checks before merge:
- `typecheck-and-build` (from `pr-checks.yml`): public config holds no private keys, types, tests, build
- `label` (from `semver-label.yml`)
- `buildbot/nix-eval` and `buildbot/nix-build` (the flake's `checks`)

### Adding a check

Ask Olive first. In December 2026 this repo had 12 custom gates and 10,000 lines
of scripts behind them, added one incident at a time, and they blocked real work
more than they caught mistakes. When something breaks, fix it, and add an
ordinary test in `src/` if a test would have caught it. Do not add a CI gate, a
required check or a script that polices wording, docs or deletions.

Do not leave pull requests open. Merge it, or close it and say why.

### Release flow

There is none, by design. This repo is a Nuxt storefront deployed to Cloudflare
Pages; it publishes no package to any registry, so there is no version to bump
and no artifact to attach a release to. `.github/workflows/release-plz.yml` and
`release-plz.toml` were removed because `release-plz` is a Rust-crates tool: it
requires a `Cargo.toml`, and it failed 90 of 90 runs from 2026-05-18 until it was
deleted. Do not reintroduce it.

Conventional-commit PR titles are still meaningful here — `semver-label.yml`
reads them to set the `semver:*` label that `auto-merge.yml` gates merges on —
but they drive merge policy, not versioning.
