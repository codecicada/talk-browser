# Proposal

- Clear all 55 ESLint warnings in `talk_browser/src/`.
- Make `npm run lint` fail on any warning.
- No runtime behaviour changes.

## Why

The `lint` job fails only on errors. That lets 55 warnings collect as CI annotations, where they hide the warnings that matter, and nothing stops the count from growing.

## What Changes

- Fix the mechanical rules with `npm run lint:fix`.
- Write the JSDoc that the jsdoc rules flag.
- Add `--max-warnings 0` to the `lint` script.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `ci-cd-pipeline`: the lint requirement fails on warnings as well as errors.

## Impact

`talk_browser/package.json`, 15 files under `talk_browser/src/`.

## Non-goals

- Linting `tests/`, which has 38 warnings (left for a follow-up).
- Changing the `@nextcloud` ESLint config.
- Node.js 24 deprecations, which belong to `upgrade-node-24`.
