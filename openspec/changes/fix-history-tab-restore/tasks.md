# Tasks

All commands run from `talk_browser/` unless noted.

## 1. Tests first

- [x] 1.1 In `talk_browser/tests/js/components/App.test.js`, add a `history` block. Spy on `window.history.pushState`. Simulate Back and Forward by calling `replaceState` to the entry's path, then dispatching `popstate` with the entry's `{ token, tab }`. Cases:
  - From A on `media`, select B, then Back to `{ A, media }`: expect `selectedToken` `A`, `activeTab` `media`, path `/apps/talk_browser/A/media`, and no `pushState` call during the restore.
  - From B on `file`, Back to `{ A, media }`, then Forward to `{ B, file }`: expect B on `file` and no `pushState` call.

  Select B through the `ConversationPicker` stub's `input` event, not by assigning `vm.selectedToken`, so 2.1 can rewire the picker without rewriting the test. Verify: `npx vitest run tests/js/components/App.test.js` fails on both cases.
  - tdd: yes — the lost tab and the extra entry are the bug
  - Acceptance: one test per new `browser-history-navigation` scenario. "Back button returns to another conversation's non-overview tab" and "Restoring another conversation does not create a new history entry" share the first case. "Forward button returns to another conversation's tab" is the second.
  - red: `npx vitest run tests/js/components/App.test.js` → `Tests  2 failed | 6 passed (8)`:
    - `Back from B restores A on its saved tab without pushing` → `AssertionError: expected 'overview' to be 'media'`
    - `Forward to B restores B on its saved tab without pushing` → `AssertionError: expected 'overview' to be 'file'`
- [x] 1.2 In the same block, add two regression cases that already pass:
  - A picker switch from A on `media` to B opens B on `overview` and calls `pushState` once with `{ token: 'B', tab: 'overview' }`.
  - An `input` event for the open conversation A, on `media`, keeps `media` and calls no `pushState`.

  Verify: both pass before the fix and after it.
  - tdd: no — they guard current behaviour that the fix must keep
  - Acceptance: covers "Automatic tab reset on conversation switch does not create an extra entry"
- [x] 1.3 In the same block, add `a restore whose URL needs rewriting replaces the entry, not pushes`. From A on `media`, select B. Then go Back to an entry with `null` state at `/apps/talk_browser/A/bogus`. Expect A on `overview`, the URL rewritten with `replaceState({ token: 'A', tab: 'overview' })`, and no `pushState`. Verify: it fails after 2.1 and before 2.2.
  - tdd: yes — added during apply. Once 2.1 keeps the tab, a restored path matches the URL and nothing is written, so 1.1 no longer reaches the dead guard. This case still does.
  - Acceptance: covers "Popstate restoration does not create a new history entry" for a restore that changes the URL
  - red: `npx vitest run tests/js/components/App.test.js` after 2.1 → `Tests  1 failed | 8 passed (9)`:
    - `a restore whose URL needs rewriting replaces the entry, not pushes` → `AssertionError: expected "pushState" to not be called at all, but actually been called 1 times`

## 2. Fix

- [x] 2.1 In `talk_browser/src/App.vue`:
  - Bind the picker with `:value="selectedToken"` and `@input="selectConversation"`.
  - Add `selectConversation(token)`. It returns when `token === selectedToken.value`. Otherwise it sets `activeTab` to `'overview'`, clears `highlightId`, then sets `selectedToken`.
  - Expose `selectConversation` from `setup()`.
  - Remove the `if (oldToken)` tab reset from the `selectedToken` watcher, and update the comment above the watcher.

  Verify: `npx vitest run tests/js/components/App.test.js`. 1.1 and 1.2 pass; 1.3 fails until 2.2.
  - Done: 1.1 passed outright, `pushState` included. The restored path matches the URL, so `updatePath` writes nothing (see 1.3).
  - tdd: yes — 1.1 is the red
  - Acceptance: design Decision 1. The empty-token branch and the closing non-overview `load()` are unchanged.
- [x] 2.2 In `handlePopstate`, clear `isRestoringFromPopstate` in `nextTick(() => { isRestoringFromPopstate = false })`, not synchronously. Import `nextTick` from `vue`. Update the guard's comment. Verify: `npx vitest run tests/js/components/App.test.js` passes.
  - tdd: yes — 1.3 is the red
  - Acceptance: design Decision 2
- [x] 2.3 Run the full checks. Verify: `npm run lint`, `npx vitest run` and `npm run build` all pass with no new warnings.
  - tdd: no — integration check
  - Acceptance: CI's `lint`, `build` and `test-js` would pass

## 3. End-to-end

- [x] 3.1 In `talk_browser/tests/e2e/seed.mjs`, create a second conversation, `CONVERSATION_NAME_B` (`'E2E second room'`, exported from `helpers.js`; a name containing `'E2E fixture'` would make the other specs' role queries match two options). Make `removeOldConversations()` remove it too, and write its token to `.seed.json` as `tokenB`. Verify: `npm run seed` in `tests/e2e/` prints both tokens.
  - tdd: no — fixture setup
  - Acceptance: re-running the seed leaves exactly one room of each name
- [x] 3.2 In `talk_browser/tests/e2e/specs/history.spec.js`, add `back and forward between conversations restore each tab`:
  1. Open A on `media`. Select B in the picker, then switch B to `file`.
  2. Press Back: expect B on `overview`. Press Back again: expect A on `media`.
  3. Press Forward: expect B on `overview`. Press Forward again: expect B on `file`.

  Check each step with `expectTab` and the matching URL. Run it on your own compose stack, with a unique `-p` project and a free `NC_PORT`. Do not touch other containers. Verify: the new flow passes and the other specs still pass.
  - tdd: no — 1.1 is the red for this bug; this flow confirms the fix in a real browser
  - Done: `npx playwright test` on a throwaway compose stack (own project and port, torn down after) → `7 passed`
  - Acceptance: the browser-level form of the 1.1 scenarios

## Workflow follow-up
- Open the PR, verify it green by check name, archive the change, verify the applied delta, and merge only when a human asks.
