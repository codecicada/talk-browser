# Tasks

All commands run from `talk_browser/`.

## 1. Tests first

- [x] 1.1 Write `talk_browser/tests/js/path.test.js` for `parseAppPath` and `buildAppPath`. Cases: pretty and `/index.php/` forms, each with root `''` and `/nextcloud`; unknown tab; trailing slash; app root alone; prefix not at the start; percent-encoded and malformed tokens; `buildAppPath` with and without a token or tab. Verify: `npx vitest run tests/js/path.test.js` fails on the `/index.php/` cases.
  - tdd: yes — the `/index.php/` parse is the bug
  - Acceptance: one case per `url-routing` scenario of this change
  - Test seam: `src/utils/path.js` first holds the current `App.vue` logic moved verbatim (`replace(base, '')`), so the red shows the bug, not a missing module
  - red: `npx vitest run tests/js/path.test.js` → `Tests  12 failed | 8 passed (20)`:
    - `with no web root > reads token and tab from the front-controller form` → `AssertionError: expected { token: 'index.php', tab: null } to deeply equal { token: 'abc123xy', tab: 'links' }`
    - `with a subdirectory web root > reads token and tab from the front-controller form` → `AssertionError: expected { token: 'nextcloud', tab: null } to deeply equal { token: 'abc123xy', tab: 'links' }`
    - `reads an unknown tab as no tab` → `AssertionError: expected { token: 'index.php', tab: null } to deeply equal { token: 'abc123xy', tab: null }`
    - `reads a malformed percent-escape as no conversation` → `URIError: URI malformed`
    - `reads /apps/talk_browserx/abc123xy/links as no conversation (prefix not at the start)` → `AssertionError: expected { token: 'x', tab: null } to deeply equal { token: null, tab: null }`
- [x] 1.2 Add `talk_browser/tests/e2e/specs/index-php-deep-link.spec.js`: open `/index.php/apps/talk_browser/{token}/links`; expect the conversation heading, the Links tab selected and the seeded link. Verify: `npx playwright test specs/index-php-deep-link.spec.js` against the dev stack.
  - tdd: yes — fails on the unfixed build
  - Acceptance: the flow lands on the seeded conversation's Links tab, and the URL settles on the pretty form
  - red: `npx playwright test` on the unfixed build → `1 failed | 5 passed`, `index-php-deep-link.spec.js:10` → `Error: expect(locator).toBeVisible() failed` (heading `E2E fixture` not found)

## 2. Fix

- [x] 2.1 In `talk_browser/src/utils/path.js`, replace the moved logic with an anchored match: escaped web root, optional `/index.php`, `/apps/talk_browser`, then `/(.*)` or the end. Verify: `npx vitest run tests/js/path.test.js` is green.
  - tdd: yes — 1.1 is the red
  - Acceptance: every case in 1.1 passes
  - red: see 1.1 (green after: `Tests  21 passed (21)`, with an added case for a web root the pathname percent-encodes)
- [x] 2.2 In `talk_browser/src/App.vue`, make `parsePath()` call `parseAppPath(window.location.pathname, getRootUrl(), VALID_TABS)` and `updatePath()` build with `buildAppPath(BASE, token, tab)`. Verify: `grep -n "parseAppPath\|buildAppPath" src/App.vue` shows both.
  - tdd: yes — 1.2 is the red
  - Acceptance: `VALID_TABS` and `BASE` stay in `App.vue`; `routesSync.test.js` unchanged and green
  - red: see 1.2 (green after: `6 passed`)

## 3. Verification

- [x] 3.1 Run `npm ci && npm test && npm run test:coverage && npm run lint && npm run build`. Verify: all exit 0.
  - tdd: no — verification only
  - Acceptance: coverage stays at 100% on `src/utils/**`
- [x] 3.2 Run every Playwright flow against the dev stack. Verify: `npx playwright test` passes.
  - tdd: no — verification only
  - Acceptance: all flows pass, the new one included
