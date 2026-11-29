---
slug: fix-shared-items-load-races
title: Stop switching conversations from leaving tabs stale or empty
created: 2026-11-28
source: testing-strategy review on 2026-11-28; step 4 of its plan, races found by reading useSharedItems.js and App.vue
---

## Why

When the conversation changes, `App.vue` (the `selectedToken` watcher) calls
`reset()` on every tab store. Reading `src/composables/useSharedItems.js`
suggests two races there. No test covers the composables, so neither is
confirmed yet.

1. **Old conversation's items shown in the new one.** `load()` and
   `loadMore()` pass no abort signal to `fetchSharedItems` and never check the
   token again. A request for conversation A that resolves after `reset()` sets
   `items` to A's data and `loaded = true`. Opening that tab in conversation B
   then returns early from `load()` and shows A's items.
2. **Links tab stays empty after a switch.** `reset()` aborts the running link
   scan and sets `loaded = false`. The aborted `load()` then runs its
   `finally`, which sets `loading = false` and `loaded = true`. B's Links tab
   never loads.

## What

- Test environment: `happy-dom` for these files only (per-file environment
  comment), with `src/api/talk.js` mocked.
- `talk_browser/tests/js/useSharedItems.test.js`. Write these first; the two
  races must fail before the fix:
  - a link scan stops at `MAX_LINK_SCAN_PAGES` (3), and `scanMore` continues
    from the cursor
  - `reset()` during a link scan leaves `loading` and `loaded` both `false`
    (race 2)
  - a `fetchSharedItems` result that resolves after `reset()` is dropped
    (race 1)
  - a `loadMore` result that resolves after a token change is dropped
  - an empty first load sets `loaded` and does not fetch again
  - an OCS error message ends up in `error`
- `talk_browser/tests/js/useListBehavior.test.js`: search filtering through
  `getSearchFields`, the empty-state titles, and `scrollToItem('1"]<x')`
  touching no element.
- Fix in `useSharedItems.js`: mark each load with the token or a generation
  number and drop results that no longer match; do not set `loaded` on abort;
  pass an `AbortSignal` to `fetchSharedItems`.

## Open questions

- Generation counter, abort signals, or both? Abort also saves bandwidth, but
  needs `fetchSharedItems` in `src/api/talk.js` to accept a signal.
- Spec home: a MODIFIED requirement in `link-scan-cancellation`, which already
  covers aborting scans, or a new capability for tab-store state across
  conversation switches?
- Can the races be reproduced by hand on the dev stack (throttled network,
  quick switch) to confirm them before the change opens?
