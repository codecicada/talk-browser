# Proposal

- Build, test and lint on Node.js 24 in CI, read from one root `.nvmrc`.
- Raise `engines` to `node >=24` and `npm >=11`.
- Move `checkout`, `setup-node` and `upload-artifact` from `@v4` to `@v7`.

## Why

Node.js 20 reached end of life in April 2026. CI still runs it; local development runs 24. The `@v4` actions target Node 20 too, so every CI run warns.

## What Changes

- Root `.nvmrc`; `setup-node` reads it in `ci.yml` and `e2e.yml`.
- Both `package.json` files and lockfiles get the new `engines`.
- `README.md` names Node.js ≥ 24 and npm ≥ 11.

## Capabilities

### Modified Capabilities

- `ci-cd-pipeline`: the Node.js requirement names `.nvmrc` and 24; a new requirement keeps actions off deprecated runtimes.

## Impact

CI and dev tooling only; no shipped file changes.

## Non-goals

- Node.js 26.
- Bumping npm dependencies.
- Switching `l10nSync.test.js` to recursive `readdirSync`.
