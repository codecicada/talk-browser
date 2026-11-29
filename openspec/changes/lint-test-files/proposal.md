# Proposal

- Run `npm run lint` over `talk_browser/tests/` too, under the same zero-warning gate.
- Drop `jsdoc/require-jsdoc` in `*.test.js` and `*.spec.js` only. Shared test helpers keep every rule.
- Clear the 42 warnings and 20 errors that `tests/` reports today.

## Why

Lint covers `src/` only, so problems in test code collect unseen. `tests/e2e/` is its own npm package, so its `@playwright/test` imports do not resolve from `talk_browser/`.

## What Changes

- `.eslintrc.js` gets overrides for test files and `tests/e2e/`.
- JSDoc and formatting fixes under `tests/`.
- `lint` and `lint:fix` add `tests/` and `.mjs`.

## Capabilities

### Modified Capabilities

- `ci-cd-pipeline`: the lint requirement names `src/` and `tests/` as its scope.

## Impact

`talk_browser/.eslintrc.js`, `talk_browser/package.json`, about 20 files under `talk_browser/tests/`.

## Non-goals

- Changing the `@nextcloud` ESLint config.
- Installing e2e dependencies in the `lint` job.
- Changing test behaviour.
