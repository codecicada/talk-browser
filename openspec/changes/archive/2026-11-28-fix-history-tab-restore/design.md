# Design

## Context

See proposal.md - Why. Three paths set `selectedToken` in `src/App.vue`: the picker's `v-model`, the first load (`useConversations.js`, old token `null`), and `handlePopstate`. The `selectedToken` watcher cannot tell them apart. When the old token is set, it forces `activeTab` to `overview` and clears `highlightId`. `handlePopstate` sets `isRestoringFromPopstate`, assigns both refs and clears the flag synchronously. Vue 2.7 runs `watch` callbacks later, in the scheduler flush, so the URL watcher always reads `false`. `updatePath` writes only when the path changed. Restores pushed nothing so far only because the path matched, and the forced `overview` breaks that match.

## Decision 1: The picker resets the tab, not the watcher

**Decision.** The picker binds `:value="selectedToken"` and `@input="selectConversation"`. `selectConversation(token)` returns when `token` is already selected. Otherwise it sets `activeTab` to `overview`, clears `highlightId`, then sets `selectedToken`. The watcher drops its `if (oldToken)` tab reset. It keeps the store reset, the overview fetch, the empty-token branch (`overview`, no highlight) and the closing `load()` of a non-overview tab.

**Consequences.** A popstate restore keeps the tab from the history entry. A picker switch changes both refs in one tick, so the URL watcher runs once and pushes a single entry. A click on the open conversation keeps its tab. The first load is unchanged: `onMounted` restores the tab, and the old token is `null`.

**Alternatives.** *Keep the reset in the watcher and skip it while restoring:* fewer lines, but every future caller of `selectedToken` inherits the reset unless it knows about the flag.

## Decision 2: The popstate guard lasts until the watchers have run

**Decision.** `handlePopstate` sets `isRestoringFromPopstate = true`, assigns both refs, then clears the flag in `nextTick`. Vue 2.7 queues the scheduler flush on the first ref change, before this `nextTick` callback, and watchers triggered during the flush join the same flush. So the URL watcher reads `true` and calls `replaceState`, or does nothing when the path is unchanged.

**Consequences.** A restore never pushes, even when `buildAppPath` differs from the entry's path, such as a `null` state with an invalid tab. This matches the existing "Popstate restoration does not create a new history entry" scenario.

**Alternatives.** *`flush: 'sync'` on the URL watcher:* `selectedToken` and `activeTab` would each fire it. A picker switch would push twice, unless the tab were set first and its push skipped. *Remove the flag and rely on path equality:* the `null`-state edge would still push.
