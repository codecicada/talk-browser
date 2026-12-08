# Design

## ADR 1: Tab visibility derives from the overview App already loads

### Context
`App.vue` fetches `fetchShareOverview` on every conversation change and owns `overviewData`, `overviewLoading` and `overviewError`. `ContentTabs.vue` renders the static `TABS` list from `data()`. `OverviewPanel.vue` already treats a type as empty when `overviewData[objectType]` is missing or an empty array.

### Decision
Extend the `ContentTabs` seam with a `hiddenTabs` prop (array of tab ids, default `[]`) and turn its `tabs` from data into a computed that drops hidden ids except `activeTab`. `App.vue` computes `hiddenTabs`: empty while the overview is loading, failed, or there is no conversation; otherwise every tab whose `objectType` is neither `null` nor `links` and has no items. A pure helper `overviewHasItems(overview, objectType)` in a new `src/utils/overview.js` holds the emptiness rule; `OverviewPanel` reuses it.

Needed by: "Hide tabs the overview proves empty", "Show every tab when emptiness is unknown", "Active tab stays visible".

### Consequences
No new request. The tab bar may shrink once the overview arrives; acceptable since the overview is the first panel shown.

### Alternatives
- Probe each tab's share endpoint: one request per tab per conversation, for data the overview already has.
- Hide tabs inside `ContentTabs` by passing it `overviewData`: couples the tab bar to the API shape.

## ADR 2: Conversation emptiness via a cached, rate-limited overview probe

### Context
`/v4/room` carries no shared-item count. `filteredConversations` in `App.vue` is the single seam that filters and sorts the list. `ConcurrencyLimiter` (`src/utils/concurrency.js`) already caps parallel requests for link previews. The conversation list is loaded once per page load.

### Decision
New composable `src/composables/useConversationContent.js` keeps a reactive map `token -> true | false` (absent = unknown). `check(tokens)` enqueues `fetchShareOverview(token, 1, signal)` through a `ConcurrencyLimiter(4)` for tokens not yet in the map and stores `overviewHasItems` across the tab types. Failures leave the token unknown. `cancel()` aborts pending probes. `App.vue` calls `check` when `hideEmptyConversations` turns true (and once conversations load while it is true), `cancel` when it turns false, and records the open conversation's overview result in the map to skip its probe. `filteredConversations` drops a conversation only when the map says `false` and it is neither Note to self nor `selectedToken`. The preference uses `talk_browser.hideEmptyConversations` with the same read/write helpers as `hideGroupConversations`; `SettingsPanel` gains a matching checkbox and `update:hide-empty-conversations` event.

Needed by: "Toggle visibility of conversations with nothing shared", "Persist empty conversation visibility preference".

### Consequences
With the toggle unchecked, opening the app costs one small overview request per conversation, four at a time. The map lives for the page session: a conversation that gains its first share stays hidden until reload. Links-only conversations are hidden (proposal non-goal).

### Alternatives
- Probe always, regardless of the toggle: costs every user the requests for a feature that is off by default.
- Scan chat messages for links too: one 200-message request per conversation, still incomplete.
- Persist the map in `localStorage`: stale across sessions with no invalidation signal.
