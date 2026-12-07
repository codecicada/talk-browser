# Design

## Context

Motivation: see proposal.md. The list order is set in two places today:
`useConversations.load()` puts Note to self first, and `App.vue`'s
`filteredConversations` computed drops group conversations when the
"hide group conversations" preference is on. `ConversationPicker` filters
that list by search text and keeps its order. The group preference is read
from and written to `localStorage` in `App.vue`, and `SettingsPanel` gets it
as a prop and emits an `update:` event.

Talk's room objects already carry `lastActivity` (Unix seconds),
`unreadMessages`, `displayName` and `type`.

## Decision

1. **Seam: `filteredConversations` in `App.vue`.** It becomes
   "filter by group preference, then sort". `ConversationPicker` is
   unchanged, so search keeps narrowing an already sorted list
   (scenario *Conversation sort orders*).
2. **New module `src/utils/conversationSort.js`** exports the four order ids,
   the default, `isConversationSort(value)` and
   `sortConversations(list, order)`. It returns a new array: Note to self
   first, the rest sorted by the order, ties left in API order (stable
   `Array.prototype.sort`). Names compare with an `Intl.Collator` at
   `sensitivity: 'base'`. Needed by every scenario under *Conversation sort
   orders* and *Note to self stays first*. Pure and in `src/utils/`, so the
   existing 100% coverage threshold covers it.
3. **New config key `talk_browser.conversationSort`** in `localStorage`, read
   and written in `App.vue` beside the group preference, with the same
   try/catch. Unknown values fall back to the default. Needed by
   *Persist sort preference*.
4. **`SettingsPanel`** gets a `conversationSort` prop and emits
   `update:conversation-sort`, the same pattern as the group toggle. The
   control is `NcCheckboxRadioSwitch` with `type="radio"`, one per order,
   under a "Sort conversations" label in the View section. Needed by
   *Choose conversation sort order*.
5. **Pinning moves to the sort.** `sortConversations` owns "Note to self is
   first". `load()` keeps prepending Note to self, because it also
   guarantees the conversation is present when `/v4/room` omits it; it no
   longer has to be the only thing that holds the position.

## Consequences

- Existing users see Recent activity order instead of API order on their
  next load. Accepted in explore.
- The order is recomputed only when the conversation list or the preference
  changes. The list is not polled, so unread counts and activity are as of
  the last load.
- Three new strings to translate ("Sort conversations", "Recent activity",
  "Unread first"). The name orders reuse the existing "Name A→Z" and
  "Name Z→A" list-sort strings so the app uses one spelling.

## Alternatives

- **Extend `sortItems` in `utils/sort.js`.** Its keys read shared-item
  fields (`timestamp`, `messageParameters.file.size`) and its
  `key-dir` string cannot express "Unread first, then recent". Mixing
  conversations in would couple two unrelated lists. Rejected.
- **Sort inside `useConversations`.** The composable would need the
  preference, which lives in `App.vue` with the other view preferences.
  Rejected.
- **Sort control beside the search box.** Rejected in explore in favour of
  the settings modal.
