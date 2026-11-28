## Why

In `App.vue`, the `updatePath()` function uses `window.history.replaceState` exclusively when syncing the URL to the current conversation and tab. Because `replaceState` overwrites the current history entry instead of pushing a new one, the browser's Back and Forward buttons have no effect when users navigate between conversations or tabs. Users expect standard browser history navigation to return them to the previous conversation or tab.

## What Changes

- Replace `window.history.replaceState` with `window.history.pushState` in `updatePath()` when the navigation represents an intentional user action (conversation switch or tab switch), so each navigation creates a new history entry.
- Keep `replaceState` for the initial page load and any non-user-initiated URL updates (e.g. restoring state on mount) to avoid polluting the history stack.
- Add a `popstate` event listener that reads the URL path and restores `selectedToken` and `activeTab` when the user presses Back or Forward.

## Capabilities

### New Capabilities
- `browser-history-navigation`: Defines the contract for how the app integrates with the browser's history API — when to push vs. replace, and how to restore state from `popstate` events.

### Modified Capabilities
<!-- No existing specs are affected by this change. -->

## Impact

- **Code**: `talk_browser/src/App.vue` — `updatePath()`, the `watch([selectedToken, activeTab], ...)` watcher, and `onMounted` lifecycle hook.
- **User-facing**: Back and Forward browser buttons now navigate between previously visited conversations and tabs within the app.
- **APIs / Dependencies**: No API changes. No dependency changes. Uses standard `window.history.pushState` and `popstate` event, which are already available in all supported browsers.
