# Tasks

All commands run from `talk_browser/`. Baseline: `npx eslint --ext .js,.mjs tests/` reports 42 warnings and 20 errors.

## 1. Gate first

- [x] 1.1 Change `lint` in `package.json` to `eslint --ext .js,.mjs,.vue src/ tests/ --max-warnings 0`, and `lint:fix` to `eslint --ext .js,.mjs,.vue src/ tests/ --fix`. Verify: `npm run lint` now exits 1 and lists files under `tests/`. Acceptance: spec scenario "Lint fails on a warning in test code" holds while the warnings remain.
  - tdd: yes — the gate scope is the spec change; its red is `npm run lint` passing on main while `tests/` has warnings
  - red: `npm run lint` on main exits 0 while `npx eslint --ext .js,.mjs tests/` reports 42 warnings; with the new script → `✖ 62 problems (20 errors, 42 warnings)`, exit 1

## 2. ESLint overrides

- [x] 2.1 Add an override in `.eslintrc.js` for `**/*.test.js` and `**/*.spec.js` that turns off `jsdoc/require-jsdoc`. Verify: `npx eslint --ext .js,.mjs tests/` shows no `require-jsdoc` warning in a `*.test.js` or `*.spec.js` file. Acceptance: the warnings in `mount.js`, `global-setup.js` and `seed.mjs` remain.
  - tdd: no — lint config; the lint run is the check
- [x] 2.2 Add an override for `tests/e2e/**` that ignores `^@playwright/test$` in `import/no-unresolved` and allows `@playwright/test` in `n/no-missing-import`. Add an override for `tests/e2e/seed.mjs` that turns off `n/shebang` and `n/no-process-exit`. Verify: none of those four rules reports under `tests/e2e/`. Acceptance: an import of a missing local file in `tests/e2e/` still errors.
  - tdd: no — lint config; the lint run is the check
  - checked: `tests/e2e/__probe.js` importing `./nope.js` → `import/no-unresolved` and `n/no-missing-import` errors (probe deleted)

## 3. Fix the remaining problems

- [x] 3.1 Remove the 2 `padded-blocks` errors in `tests/js/components/LinkList.test.js`. Verify: eslint on that file shows no `padded-blocks`.
  - tdd: no — whitespace only
- [x] 3.2 Complete the incomplete JSDoc in `tests/js/components/LinkList.test.js` and `SettingsPanel.test.js` with a described `@param` for each parameter. Verify: eslint on both files shows 0 problems.
  - tdd: no — comments only, and lint is the check
- [x] 3.3 Write JSDoc for the shared helpers: `tests/js/components/mount.js` (1 function), `stubs.js` (3 missing `@param`), `tests/e2e/helpers.js` (2 missing `@param`, 4 descriptions), `global-setup.js` (1), `seed.mjs` (6). Verify: `npx eslint --ext .js,.mjs tests/` reports 0 problems. Acceptance: each comment has a one-line summary that matches the code and a described `@param` per parameter.
  - tdd: no — comments only, and lint is the check

## 4. Integration

- [x] 4.1 Run `npm run lint`, `npm test`, `npm run test:coverage` and `npm run build`. Verify: all four exit 0. Acceptance: test count unchanged, coverage gate met.
  - tdd: no — integration check over the earlier groups
  - result: lint exit 0; 21 files / 241 tests pass; coverage 100% on all metrics; build exit 0. A probe function without JSDoc in `tests/js/__probe.js` made `npm run lint` exit 1 (probe deleted)
- [x] 4.2 Run `openspec validate lint-test-files --strict`. Verify: it reports valid.
  - tdd: no — validation of the change artifacts

## Workflow follow-up

- Open PR, verify CI green on head SHA, archive, verify the applied delta, merge on request.
