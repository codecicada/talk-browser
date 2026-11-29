# Tasks

All commands run from `talk_browser/`.

## 1. Tests first

- [x] 1.1 In `talk_browser/tests/js/useSharedItems.test.js`, change the OCS-error case to expect `loaded` `false` after a failed first load, and add a `retry after an error` block: `load()` fetches again after a failed first load; `retry()` after a failed first load fetches again; `retry()` after a failed `loadMore()` fetches the same page (cursor 50); a failed `scanMore()` restores `hasMore` and `retry()` continues from cursor 98. Verify: `npx vitest run tests/js/useSharedItems.test.js` fails on all five.
  - tdd: yes — the dead-end Retry is the bug
  - Acceptance: one test per `load-error-retry` scenario
  - Test seam: `useSharedItems` returns `retry: load` (what App.vue's Retry did), added before the red run so the failures are the bug, not a missing function
  - red: `npx vitest run tests/js/useSharedItems.test.js tests/js/components/App.test.js` → `Tests  9 failed | 7 passed (16)`:
    - `puts an OCS error message into error` → `AssertionError: expected true to be false` at `expect(store.loaded.value).toBe(false)`
    - `load() fetches again after a failed first load` → `AssertionError: expected "vi.fn()" to be called 2 times, but got 1 times`
    - `retry() after a failed first load fetches again` → `AssertionError: expected "vi.fn()" to be called 2 times, but got 1 times`
    - `retry() after a failed loadMore fetches the same page` → `AssertionError: expected "vi.fn()" to be called 3 times, but got 2 times`
    - `a failed scanMore() restores hasMore and retry() continues from the same cursor` → `AssertionError: expected false to be true` at `expect(store.hasMore.value).toBe(true)`
- [x] 1.2 Write `talk_browser/tests/js/components/App.test.js` (`// @vitest-environment happy-dom`, `src/api/talk.js` mocked, `useSharedItems` wrapped to spy on `reset()`, child components stubbed, `mount` from `./mount.js`): B's overview kept when A's resolves after it, and A's signal aborted; A's result and `finally` ignored while B's overview loads; a `null` token runs every store's `reset()` and clears the overview; Retry after a load error calls the API again. Verify: `npx vitest run tests/js/components/App.test.js` fails on all four.
  - tdd: yes — the races and the dead-end Retry are the bug
  - Acceptance: one test per new `link-scan-cancellation` scenario, plus the Retry button
  - red: same run as 1.1:
    - `keeps B's overview when A's resolves after it` → `AssertionError: expected { file: [ 'A' ], …(1) } to deeply equal { file: [ 'B' ] }`
    - `ignores A's result and finally while B's overview is loading` → `AssertionError: expected { file: [ 'A' ], …(1) } to deeply equal {}`
    - `resets every tab store and clears the overview` → `AssertionError: expected "vi.fn()" to be called 1 times, but got 0 times`
    - `calls the API again after a load error` → `AssertionError: expected "vi.fn()" to be called 2 times, but got 1 times`

## 2. Fix

- [x] 2.1 In `talk_browser/src/api/talk.js`, add an optional `signal = null` third parameter to `fetchShareOverview` and pass it to `axios.get`. Verify: `grep -n "signal" src/api/talk.js` shows it in all three fetchers.
  - tdd: yes — 1.2's abort assertion is the red
  - Acceptance: existing callers with 1 or 2 arguments are unchanged
  - red: see 1.2, `keeps B's overview when A's resolves after it`
- [x] 2.2 In `talk_browser/src/composables/useSharedItems.js`, record the failed step, add `retry()`, stop setting `loaded` on a failed first load, restore `hasMore` when `scanMore()` fails, clear the record in `reset()`. Verify: `npx vitest run tests/js/useSharedItems.test.js` is green.
  - tdd: yes — 1.1 is the red
  - Acceptance: every `load-error-retry` scenario passes
  - red: see 1.1
- [x] 2.3 In `talk_browser/src/App.vue`, give the overview fetch a generation counter and `AbortController`, write results and `finally` only while current, reset every store and clear the overview before returning on an empty token, and wire Retry to the active store's `retry()`. Leave `parsePath` and `updatePath` untouched. Verify: `npx vitest run tests/js/components/App.test.js` is green.
  - tdd: yes — 1.2 is the red
  - Acceptance: every new `link-scan-cancellation` scenario passes
  - red: see 1.2 (green after: `Tests  198 passed | 3 todo (201)` for `npm test`)

- [x] 2.4 Code-review follow-ups. In `talk_browser/src/composables/useSharedItems.js`, `retry()` does nothing while no error shows, so a double click never clears an error without fetching; test `a second retry() while the first is running fetches nothing more` in `tests/js/useSharedItems.test.js`. In `talk_browser/src/App.vue`, an empty token also sets `activeTab` to `overview` and clears `highlightId`, so the next conversation does not inherit them; asserted in the empty-token test of `tests/js/components/App.test.js`. Verify: `npm test` is green.
  - tdd: no — hardening found in review after the fix; the double-click test also passes on the unguarded code, since `load()` is a no-op there
  - Acceptance: both tests pass

## 3. Verification

- [x] 3.1 Run `npm ci && npm test && npm run test:coverage && npm run lint && npm run build`. Verify: all exit 0.
  - tdd: no — verification only
  - Acceptance: no new lint warnings in `src/`
- [x] 3.2 Run the Playwright smoke suite against a dev stack per `talk_browser/tests/e2e/README.md`. Verify: every flow passes.
  - tdd: no — regression check only
  - Acceptance: all flows pass; the stack is torn down
