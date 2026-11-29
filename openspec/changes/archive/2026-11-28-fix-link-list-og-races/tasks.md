# Tasks

All commands run from `talk_browser/`.

## 1. Tests first

- [x] 1.1 In `talk_browser/tests/js/components/LinkList.test.js`, add a `deferred()` helper and replace the `it.todo` `does not fetch a row twice while its first fetch is pending` with a test: row 1's `fetchOgMeta` stays pending, `items` gains a row, row 1 intersects again. Verify: `npx vitest run tests/js/components/LinkList.test.js` fails on it.
  - tdd: yes — the duplicate fetch is the bug
  - Acceptance: covers `link-og-metadata` "Metadata fetch pending when the list changes"
  - red: `npx vitest run tests/js/components/LinkList.test.js` → `AssertionError: expected "vi.fn()" to be called 1 times, but got 2 times`
- [x] 1.2 In the same file, add `re-observes only rows with no OG metadata stored or pending`: rows 1 (stored) and 2 (pending) are not observed after `items` changes. Verify: the run fails on it.
  - tdd: yes — `_reobserve()` observes every row today
  - Acceptance: covers "Rows with metadata are not observed"
  - red: `npx vitest run tests/js/components/LinkList.test.js` → `AssertionError: expected [ '1', '2', '3', '4' ] to deeply equal [ '3', '4' ]`
- [x] 1.3 In the same file, replace the `it.todo` `does not start a second image fetch for a row whose first fetch is pending` with a test: row 1's `fetchOgImage` stays pending while `items` gains a row. Verify: the run fails on it.
  - tdd: yes — the duplicate image fetch is the bug
  - Acceptance: covers "Image fetch pending when the list changes"
  - red: `npx vitest run tests/js/components/LinkList.test.js` → `AssertionError: expected [ 'https://example.com/page-1', …(2) ] to deeply equal [ 'https://example.com/page-1', …(1) ]`
- [x] 1.4 In the same file, replace the `it.todo` `revokes a blob URL that resolves after its row left the list` with a test: row 1 leaves `items`, then its image resolves. Verify: the run fails on it.
  - tdd: yes — the late blob is stored until destroy
  - Acceptance: covers "Image resolves after its row left the list"
  - red: `npx vitest run tests/js/components/LinkList.test.js` → `AssertionError: expected "revokeObjectURL" to be called with arguments: [ 'blob:late-1' ]`
- [x] 1.5 In the same file, add `revokes a blob URL that resolves after the list is destroyed`. Verify: the run fails on it.
  - tdd: yes — the `_destroyed` guard drops the blob unrevoked
  - Acceptance: covers "Image resolves after destroy"
  - red: `npx vitest run tests/js/components/LinkList.test.js` → `AssertionError: expected "revokeObjectURL" to be called with arguments: [ 'blob:late-1' ]`

- [x] 1.6 In the same file, add `retries an image whose fetch failed after its row left the list` (found in code review). Verify: the run fails on it.
  - tdd: yes — a late failure marks the row failed for good
  - Acceptance: covers "Image fails after its row left the list"
  - red: `npx vitest run tests/js/components/LinkList.test.js` → `AssertionError: expected [ [ 'https://example.com/page-1' ] ] to have a length of 2 but got 1`

## 2. Fix

- [x] 2.1 In `talk_browser/src/components/LinkList.vue`, add non-reactive `_ogMetaPending` (URLs) in `created()`; `_onIntersect` adds before enqueueing, deletes in `finally`, and skips stored or pending URLs. Verify: 1.1 is green.
  - tdd: yes — 1.1 is the red
  - Acceptance: one `fetchOgMeta` per URL
  - red: see 1.1
- [x] 2.2 In the same file, make `_reobserve()` skip rows whose URL is stored or pending in OG meta. Verify: 1.2 is green.
  - tdd: yes — 1.2 is the red
  - Acceptance: only rows still needing metadata are observed
  - red: see 1.2
- [x] 2.3 In the same file, add non-reactive `_ogImagePending` (ids); `prefetchOgImages` skips pending ids, adds before `fetchOgImage`, deletes in `finally`. Verify: 1.3 is green.
  - tdd: yes — 1.3 is the red
  - Acceptance: one `fetchOgImage` per row while pending or stored
  - red: see 1.3
- [x] 2.4 In the same file, add `_storeOgBlob(id, blobUrl)`: store only when alive, the row is in `filtered` and no blob is stored; else `URL.revokeObjectURL`. Verify: 1.4 and 1.5 are green.
  - tdd: yes — 1.4 and 1.5 are the red
  - Acceptance: every blob URL is shown or revoked
  - red: see 1.4 and 1.5
- [x] 2.5 In the same file, set `ogFailed` on a rejected image only while the row is shown (`_isShown(id)`). Verify: 1.6 is green (`Tests  17 passed (17)`).
  - tdd: yes — 1.6 is the red
  - Acceptance: a row that returns retries its image
  - red: see 1.6

## 3. Verification

- [x] 3.1 Run `npm ci && npm test && npm run test:coverage && npm run lint && npm run build`. Verify: all five exit 0.
  - tdd: no — verification only
  - Acceptance: no new lint warnings in `src/`
