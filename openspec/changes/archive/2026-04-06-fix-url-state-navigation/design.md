## Context

The Talk Browser app is a Nextcloud SPA (Vue.js) that lets users browse shared items in Talk conversations. The URL path encodes the current conversation token and active tab: `/apps/talk_browser/{token}/{tab}`. The `updatePath()` function in `App.vue` (line 232) syncs the URL whenever `selectedToken` or `activeTab` changes, but it uses `window.history.replaceState` exclusively. This means every navigation overwrites the current history entry, leaving the browser history stack with only one entry. The browser's Back and Forward buttons become non-functional within the app.

The existing `parsePath()` function already knows how to extract `token` and `tab` from the URL path. The `onMounted` hook already uses `parsePath()` to restore state from the URL on initial load. These two pieces provide the foundation for restoring state on `popstate` events.

## Goals / Non-Goals

**Goals:**
- Make the browser Back and Forward buttons work when navigating between conversations and between tabs within the app.
- Avoid polluting the history stack with duplicate or programmatic entries (e.g. the initial URL on mount, or the automatic reset to "overview" when switching conversations).
- Restore both `selectedToken` and `activeTab` when the user triggers a `popstate` event.

**Non-Goals:**
- Adding a client-side router library (e.g. Vue Router). The app's routing needs are simple enough that direct History API usage is appropriate.
- Persisting or restoring scroll position, search query, sort order, or other transient UI state via the history stack.
- Changing the URL structure or the set of valid tabs.

## Decisions

**Decision: Distinguish user-initiated navigations from programmatic ones using a guard flag.**
- Rationale: The `watch([selectedToken, activeTab])` watcher fires for both user actions (clicking a conversation, clicking a tab) and programmatic updates (restoring state from a `popstate` event, resetting tab to "overview" on conversation switch). We need `pushState` for user actions and `replaceState` (or no call at all) for programmatic restorations to avoid infinite loops and history pollution.
- Approach: Introduce a reactive or plain boolean flag (e.g. `isRestoringFromPopstate`) that is set to `true` inside the `popstate` handler before updating `selectedToken`/`activeTab`, and reset to `false` afterward. The watcher checks this flag: if `true`, use `replaceState`; if `false`, use `pushState`.
- Alternative considered: Storing state in `history.state` and comparing — rejected because it adds complexity and the guard flag is simpler and more explicit.

**Decision: Store `{ token, tab }` in `history.state` for each pushed entry.**
- Rationale: While `parsePath()` can extract state from the URL, storing state directly in the history entry via `pushState(state, '', path)` provides a reliable, fast way to restore state in the `popstate` handler without URL parsing. It also allows distinguishing app-managed entries from external ones.
- Approach: Pass `{ token, tab }` as the first argument to `pushState` and `replaceState`. In the `popstate` handler, read `event.state` and fall back to `parsePath()` if `event.state` is null (e.g. for the initial entry).

**Decision: The `popstate` listener is registered in `onMounted` and cleaned up in `onUnmounted`.**
- Rationale: Standard Vue lifecycle practice. The listener must be removed to prevent memory leaks if the component is ever unmounted.

## Risks / Trade-offs

- **[Risk] Back button triggers both `selectedToken` and `activeTab` watchers, causing duplicate pushState calls** → Mitigation: The guard flag (`isRestoringFromPopstate`) ensures the watcher uses `replaceState` during state restoration, preventing new history entries from being pushed in response to a `popstate` event.
- **[Risk] The watcher fires twice when switching conversations (once for token, once for tab reset to "overview"), pushing two history entries** → Mitigation: Vue batches synchronous reactive updates, so the watcher fires once with the final values. If edge cases arise, `nextTick` can be used to debounce.
- **[Risk] Initial page load pushes an extra history entry** → Mitigation: Use `replaceState` (not `pushState`) inside `onMounted` for the initial URL sync, as currently done. Only subsequent user-initiated navigations push.
