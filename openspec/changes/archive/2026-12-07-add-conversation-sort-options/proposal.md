# Proposal

**TL;DR**
- The conversation list follows the Talk API's order, not one the user chose.
- Settings gets a "Sort conversations" choice: Recent activity (default), Name A→Z, Name Z→A, Unread first.
- Note to self stays first; the choice is saved in the browser.

## Why

Finding a conversation means scanning an unordered list; Talk itself puts recent ones on top.

## What Changes

- Settings → View: radio group with four sort orders.
- The list follows the chosen order; Note to self stays pinned first.
- Saved in `localStorage`; default Recent activity changes today's order.

## Non-goals

- Pinning Talk favourites.
- A sort control in the sidebar itself.
- Saving the choice server-side.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `settings-modal`: adds the sort choice, its ordering rules and its saved preference.

## Impact

`App.vue`, `SettingsPanel.vue`, a new `src/utils/` helper, French l10n, JS tests.
