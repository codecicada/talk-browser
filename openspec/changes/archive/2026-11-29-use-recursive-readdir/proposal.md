# Proposal

- Replace the hand-written `walk` helper in `tests/js/l10nSync.test.js` with `readdirSync(dir, { recursive: true })`.
- The test reads the same sorted list of `.js` and `.vue` files under `src/`.
- Test code only; no spec changes (`skip_specs: true`).

## Why

The helper exists because Node.js 20.0 lacked recursive `readdirSync`. Since `upgrade-node-24`, `engines` requires Node.js >= 24, so the built-in option is safe and the helper is dead weight.

## What Changes

- `talk_browser/tests/js/l10nSync.test.js`: `walk` removed; `sourceFiles` built from recursive `readdirSync`, filtered, prefixed with `src/`, sorted.

## Capabilities

None. The l10n specs name the test by what it checks, which does not change.

## Impact

Test code only; no shipped file changes.

## Non-goals

- Changing what the test checks.
- Touching other tests.
