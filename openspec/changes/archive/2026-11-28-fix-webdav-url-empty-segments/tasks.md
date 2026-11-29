# Tasks

All commands run from `talk_browser/`.

## 1. Tests

- [x] 1.1 In the `safeWebdavUrl` block of `talk_browser/tests/js/url.test.js`, add: `'/a'` and `'a/'` give `/remote.php/webdav/a`; `'a//b'`, `'/'` and `'//'` give `''`; and a regression that a nested relative path under a `/nextcloud` root keeps its separators. Verify: `npx vitest run tests/js/url.test.js` fails on the new cases only.
  - tdd: yes — the tests must fail against the current `safeWebdavUrl`
  - red: `npx vitest run tests/js/url.test.js` → `AssertionError: expected '/remote.php/webdav//a' to be '/remote.php/webdav/a'` (5 failed, the regression passed)
  - Acceptance: every new scenario of the `test-infrastructure` delta has a test; the regression passes before the fix

## 2. Fix

- [x] 2.1 In `talk_browser/src/utils/url.js`, make `safeWebdavUrl` strip leading and trailing `/`, return `''` for an empty result, and reject an empty segment beside the dot-segment guard; update its doc comment. Verify: `npm test` and `npm run test:coverage` exit 0.
  - tdd: yes — 1.1 is the red
  - red: `npx vitest run tests/js/url.test.js` → `AssertionError: expected '/remote.php/webdav/a//b' to be ''`
  - Acceptance: `url.js` stays at 100% branches, lines, functions and statements

## 3. Checks

- [x] 3.1 Run `npm run lint` and `npm run build`. Verify: both exit 0.
  - tdd: no — tooling check, no behaviour
  - Acceptance: no new lint warning in `src/utils/url.js` or `tests/js/url.test.js`
