# Proposal

**TL;DR**
- A shared-items fetch resolving after a conversation switch shows the old conversation's items.
- An aborted link scan marks the tab `loaded`, so the new conversation's Links tab never loads.
- Stamp each load with a generation, drop stale results, abort stale requests.

## Why

Switching conversations calls `reset()` on every tab store, but `useSharedItems.js` lets in-flight loads write after it.

## What Changes

- Every load, `loadMore` and `scanMore` drops results whose generation no longer matches.
- An aborted or stale load never sets `loaded`.
- `fetchSharedItems` accepts an optional `AbortSignal`; `reset()` aborts it.
- Vitest covers `useSharedItems` and `useListBehavior` (happy-dom, per file).

## Capabilities

### New Capabilities

### Modified Capabilities
- `link-scan-cancellation`: covers every tab load, not only link scans.

## Non-goals

- Manual reproduction on the dev stack; component tests for `App.vue`.

## Impact

`src/composables/useSharedItems.js`, `src/api/talk.js`, `tests/js/`, devDependency `happy-dom`.
