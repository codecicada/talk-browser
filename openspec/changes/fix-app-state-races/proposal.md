# Proposal

**TL;DR**
- A slow overview for conversation A can replace conversation B's.
- An empty token leaves old loads, scans and overview running.
- The "Could not load content" Retry button never fetches again.

## Why

PR #14 fixed races inside `useSharedItems.js`, not the `App.vue` overview fetch, the empty-token path or Retry.

## What Changes

- The overview fetch gets a generation, an abort signal, and drops stale results and `finally` updates.
- An empty token resets every tab store and clears the overview.
- `useSharedItems.retry()` clears `error` and repeats the failed step. A failed first load leaves `loaded` false; a failed `scanMore()` restores `hasMore`.

## Capabilities

### New Capabilities
- `load-error-retry`: Retry fetches again.

### Modified Capabilities
- `link-scan-cancellation`: covers the overview fetch and the empty token.

## Non-goals

- An inline error keeping loaded items visible; a `useOverview` composable.

## Impact

`src/App.vue`, `src/composables/useSharedItems.js`, `src/api/talk.js`, `tests/js/`.
