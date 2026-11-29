# Tasks

All commands run from `talk_browser/`.

## 1. Test harness

- [x] 1.1 Add `happy-dom` as a devDependency in `talk_browser/package.json` (`npm install --save-dev happy-dom`). Verify: `npm test` still passes the existing suites.
  - tdd: no — tooling only
  - Acceptance: `package.json` and `package-lock.json` list `happy-dom`; `vitest.config.js` still defaults to `node`

## 2. Tests first

- [x] 2.1 Write `talk_browser/tests/js/useSharedItems.test.js` (`// @vitest-environment happy-dom`, `vi.mock('../../src/api/talk.js')`). Cases:
  - a link scan stops at 3 pages, and `scanMore` continues from the cursor
  - `reset()` during a link scan leaves `loading` and `loaded` both `false` (race 2)
  - a `fetchSharedItems` result resolving after `reset()` is dropped (race 1)
  - a `loadMore` result resolving after a token change is dropped
  - `reset()` aborts the signal passed to `fetchSharedItems`
  - an empty first load sets `loaded` and does not fetch again
  - an OCS error message ends up in `error`

  Verify: `npx vitest run tests/js/useSharedItems.test.js` fails on races 1 and 2.
  - tdd: yes — the races are the bug
  - Acceptance: one test per scenario added to `link-scan-cancellation`
  - Test seam: `useSharedItems` now also returns `loaded`, added before the red run so the failures are the races, not a missing field
  - red: `npx vitest run tests/js/useSharedItems.test.js` → `Tests  5 failed | 3 passed (8)`:
    - race 2, `reset() during a scan leaves loading and loaded false` → `AssertionError: expected true to be false` at `expect(store.loaded.value).toBe(false)`
    - race 1, `a result resolving after reset() is dropped` → `AssertionError: expected [ { id: 1, conversation: 'A', …(1) } ] to deeply equal []`
    - `a loadMore result resolving after a token change is dropped` → `AssertionError: expected [ Array(1) ] to deeply equal []`
    - `a scan page resolving after reset() is dropped` → `AssertionError: expected [ { …(9) } ] to deeply equal []` (the existing spec scenario "Reset clears state even with active scan" was not met by the code)
    - `reset() aborts the signal passed to fetchSharedItems` → `AssertionError: expected undefined to be an instance of AbortSignal`
- [x] 2.2 Write `talk_browser/tests/js/useListBehavior.test.js` (`// @vitest-environment happy-dom`): search filtering through `getSearchFields`, the empty-state titles, `scrollToItem('1"]<x')` touching no element. Verify: `npx vitest run tests/js/useListBehavior.test.js` passes.
  - tdd: no — characterises existing, correct behaviour
  - Acceptance: no element gets the highlight class; selector built only from the parsed integer

## 3. Fix

- [x] 3.1 In `talk_browser/src/api/talk.js`, add an optional `signal = null` fifth parameter to `fetchSharedItems` and pass it to `axios.get`. Verify: `grep -n "signal" src/api/talk.js` shows it in both fetchers.
  - tdd: yes — 2.1's abort test is the red
  - Acceptance: existing callers with 3 or 4 arguments are unchanged
  - red: see 2.1, `reset() aborts the signal passed to fetchSharedItems`
- [x] 3.2 In `talk_browser/src/composables/useSharedItems.js`, add `scanGeneration`; `reset()`, `load()`, `loadMore()` and `scanMore()` bump it and abort the previous controller; every write checks generation and token; `loaded` is set only on completion. Verify: `npx vitest run tests/js/useSharedItems.test.js` is green.
  - tdd: yes — 2.1 is the red
  - Acceptance: every `link-scan-cancellation` scenario passes
  - red: see 2.1 (green after: `Tests  8 passed (8)`)

## 4. Verification

- [x] 4.1 Run `npm ci && npm test && npm run lint && npm run build`. Verify: all four exit 0.
  - tdd: no — verification only
  - Acceptance: no new lint warnings in `src/`
