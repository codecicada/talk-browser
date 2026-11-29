# Proposal

**TL;DR**
- Back or Forward between two conversations opens Overview, not the saved tab.
- The same Back pushes a new entry, which drops the Forward history.
- Only a picker switch resets the tab; a popstate restore never pushes.

## Why

The `selectedToken` watcher in `App.vue` forces `overview` on every conversation change, so it overrides the tab `handlePopstate` restored. `isRestoringFromPopstate` is cleared before the watchers run, so the URL watcher pushes.

## What Changes

- A `selectConversation(token)` picker handler resets the tab and highlight; the watcher only reloads data.
- The popstate guard stays set until the watchers have flushed.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `browser-history-navigation`: Back and Forward across conversations restore each saved tab.

## Non-goals

- Restoring `highlightId` on Back; history entries store only `{ token, tab }`.

## Impact

`src/App.vue`, `tests/js/components/App.test.js`, `tests/e2e/specs/history.spec.js`.
