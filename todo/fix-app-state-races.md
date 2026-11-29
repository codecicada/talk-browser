---
slug: fix-app-state-races
title: Stop App.vue showing stale overviews and dead-end load errors
created: 2026-11-28
source: test batch of 2026-11-28; found by fix-shared-items-load-races (PR #14), checked in source on main after PR #14 merged
---

## Why

PR #14 fixed the stale-response races inside `useSharedItems.js`. It left three
older problems around it. All three come from reading the code; none is
reproduced or covered by a test yet.

1. **Old conversation's overview shown in the new one.** The `selectedToken`
   watcher in `talk_browser/src/App.vue:369-407` awaits
   `fetchShareOverview(token)` (line 387) and writes the result to
   `overviewData` (line 388) without checking that `token` is still the
   selected one. Switch from A to B quickly: if A's request resolves after B's,
   B shows A's overview. A's `finally` (lines 398-400) also sets
   `overviewLoading = false` while B's request is still running. This is the
   race PR #14 fixed in the tab stores. `fetchShareOverview`
   (`talk_browser/src/api/talk.js:61`) takes no abort signal.
2. **An empty token leaves the tab stores as they were.** The watcher returns
   at `talk_browser/src/App.vue:370` (`if (!token) return`) before the
   `reset()` loop (lines 373-375). An empty token comes from Back to the
   app's base path: `handlePopstate` sets `selectedToken` to `null`
   (line 447). The "Select a conversation" state (lines 61-67) hides the old
   data, but in-flight loads and link scans for the old conversation keep
   running, and `overviewData` still holds its overview.
3. **The Retry button does nothing.** Any load error replaces the list with
   "Could not load content" (`talk_browser/src/App.vue:89-100`). Its Retry
   button calls `loadItems()` (line 96), which calls the store's `load()`.
   `load()` returns at once when `loaded` is `true`
   (`talk_browser/src/composables/useSharedItems.js:91`), and every error path
   sets it:
   - a failed first load sets `completed = true` (line 125), so `loaded`
     becomes `true` (line 129). `talk_browser/tests/js/useSharedItems.test.js:205`
     asserts this.
   - a failed `loadMore()` (lines 147-149) or `scanMore()` (lines 166-168)
     sets `error` after an earlier load already set `loaded`.

   `scanMore()` also sets `hasMore = false` before scanning (line 163) and
   never restores it on failure, so the "Scan more history" button stays
   hidden even once the error is cleared. The user is stuck until they switch
   conversations. Main had the same behaviour before PR #14.

## What

- Overview: tag each overview request with its token or a generation number,
  as `useSharedItems` now does, and drop results and `finally` updates that no
  longer match. Pass an `AbortSignal` to `fetchShareOverview`, as PR #14 did
  for `fetchSharedItems`.
- Empty token: reset the tab stores and clear the overview state before
  returning.
- Retry: make Retry fetch again. Either leave `loaded` false after an error,
  or give the store a `retry()` that clears the error and repeats the failed
  step: the first load, or the next page from the saved cursor. Restore
  `hasMore` when `scanMore()` fails.
- Tests first, failing before the fix:
  - `useSharedItems.test.js`: after a failed first load, `load()` fetches
    again (update the assertion at line 205); after a failed `scanMore()`,
    `hasMore` is `true` again and the next scan continues from the same cursor;
    after a failed `loadMore()`, retry fetches the same page.
  - `App.vue`, mounted with `src/api/talk.js` mocked, using the helpers in
    `talk_browser/tests/js/components/mount.js` (no App test exists yet): A then B, A's overview resolving last, keeps
    B's overview; a `null` token runs every store's `reset()`; Retry after an
    error calls the API again.

## Open questions

- Should a failed next page keep the loaded items on screen with an inline
  error, instead of the full "Could not load content" state? That changes the
  UI, so it may need a design decision.
- Move the overview fetch into a composable (`useOverview`) so it shares
  `useSharedItems`'s request tagging, or fix it in place?
- Spec home: a MODIFIED requirement in `link-scan-cancellation`, which now
  holds the generation-counter rules from PR #14, or a new capability for
  load errors and retry?
