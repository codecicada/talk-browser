# Design

## Context

See proposal.md - Why. In `App.vue`, the `selectedToken` watcher awaits `fetchShareOverview(token)` and writes the result and `overviewLoading = false` without checking that `token` is still selected; the request cannot be aborted. The watcher returns on an empty token before the `reset()` loop. The Retry button calls the store's `load()`, which returns at once because every error path in `useSharedItems.js` leaves `loaded` `true` or happens after it; `scanMore()` also leaves `hasMore` `false` after a failure.

## Decision 1: Fix the overview race in place with a generation counter

**Decision.** `App.vue` keeps `overviewGeneration` and one `AbortController`. Every run of the `selectedToken` watcher increments the generation and aborts the previous controller, then captures `{ gen, token }`. After the await, the result or error is written only while `gen` is current and `token` is still selected; `finally` clears `overviewLoading` only while `gen` is current; a superseded run returns before triggering the active tab's load. `fetchShareOverview` gains an optional third parameter `signal`, forwarded to axios; existing callers are unchanged.

**Consequences.** Same rule as `useSharedItems`, so one spec covers both. Stale overview requests stop downloading.

**Alternatives.** *A `useOverview` composable sharing `useSharedItems`'s tagging:* cleaner, but a larger refactor for one fetch.

## Decision 2: An empty token resets everything before returning

**Decision.** On an empty token the watcher bumps the overview generation, aborts it, calls every store's `reset()`, clears `overviewData`, `overviewLoading` and `overviewError`, sets `activeTab` to `overview` and clears `highlightId`, so the next conversation inherits nothing.

**Consequences.** Loads and link scans of the old conversation stop on Back to the base path.

**Alternatives.** *Leave the state, since "Select a conversation" hides it:* the scans keep running.

## Decision 3: `retry()` repeats the failed step

**Decision.** `useSharedItems` records which step failed (`load`, `loadMore` or `scanMore`). While an error shows, `retry()` clears `error` and that record, then calls the step again (with no error it does nothing); `loadMore` and `scanMore` start from the saved cursor, which a failure never moves past the last good page. A failed first load no longer sets `loaded`. A failed `scanMore()` restores `hasMore` from the cursor. `reset()` clears the record. App.vue's Retry calls `retry()`.

**Consequences.** Retry fetches again, without reloading pages already shown. Switching away from a tab whose first load failed and back also refetches, since `loaded` stays `false`.

**Alternatives.** *Only leave `loaded` false:* fixes the first load, not a failed next page. *Inline error keeping loaded items on screen:* a UI change, out of scope.
