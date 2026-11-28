## Why

The Talk Browser app has zero automated tests — no unit tests, no component tests, no PHP tests, and no test runner configuration. This makes every change a manual QA gamble. The JS utility functions (`safeUrl`, `safeWebdavUrl`, `safeFileId`, `sortItems`, `extractUrls`) enforce security invariants and correctness guarantees that are too easy to silently break, and the PHP OG extraction logic (regex parsing, URL resolution, cache TTL) is similarly fragile without regression coverage. Adding test infrastructure now, before the codebase grows further, establishes the safety net at the lowest cost.

## What Changes

- Add **Vitest** as the frontend test runner with a minimal config that handles the Vue 2.7 / `@nextcloud` import environment.
- Add `test` and `test:watch` npm scripts to `package.json`.
- Create initial JS unit test suites for the highest-value pure-function targets:
  - `src/utils/url.js` — `safeUrl()`, `safeWebdavUrl()`, `safeFileId()`
  - `src/utils/sort.js` — `sortItems()`
  - `src/api/talk.js` — `extractUrls()`
- Add **PHPUnit** configuration (`phpunit.xml`) and a composer dev-dependency on `phpunit/phpunit`.
- Create initial PHP unit test suites for:
  - `OgMetaController` — OG field extraction regex, `<title>` fallback, cache TTL logic (7-day vs 1-hour sentinel), URL scheme validation
  - `OgImageController` — OG image extraction regex, relative URL resolution, MIME validation, SSRF-style scheme rejection
- Add a CI-ready structure (`tests/js/`, `tests/php/`) so future tests slot in naturally.

## Capabilities

### New Capabilities
- `test-infrastructure`: Vitest and PHPUnit runner configuration, npm scripts, directory layout, and initial unit test suites for JS utilities and PHP controllers.

### Modified Capabilities

## Impact

- **Dependencies**: New devDependencies — `vitest`, `@vue/test-utils` (v1, for Vue 2.7), `phpunit/phpunit ^10`. No production dependency changes.
- **Package files**: `package.json` gains `test`/`test:watch` scripts and vitest devDep. A `composer.json` is needed at the app root (or extended) for PHPUnit.
- **New files**: `vitest.config.js`, `phpunit.xml`, test files under `tests/js/` and `tests/php/`.
- **CI**: No CI pipeline changes in this change (future work), but the scripts are designed to be CI-invocable (`npm test`, `vendor/bin/phpunit`).
- **Existing code**: Zero changes to production source files.
