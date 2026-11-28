## 1. Refactor updatePath to support pushState

- [x] 1.1 In `talk_browser/src/App.vue`, modify the `updatePath(token, tab)` function to accept a third parameter `push` (boolean, default `true`). When `push` is `true` and the path has changed, call `window.history.pushState({ token, tab }, '', path)`. When `push` is `false`, call `window.history.replaceState({ token, tab }, '', path)`.
- [x] 1.2 Update the initial URL sync in `onMounted` to call `updatePath(token, tab, false)` (i.e. `replaceState`) after state is restored from `parsePath()`, so the initial page load does not push an extra history entry.

## 2. Add popstate guard flag

- [x] 2.1 Add a plain (non-reactive) boolean variable `isRestoringFromPopstate` initialized to `false` in the `setup()` function.
- [x] 2.2 Update the `watch([selectedToken, activeTab])` watcher to pass `push: !isRestoringFromPopstate` to `updatePath`. When the flag is `true`, the watcher uses `replaceState`; when `false`, it uses `pushState`.

## 3. Add popstate event listener

- [x] 3.1 Import `onUnmounted` from `vue` alongside the existing lifecycle imports.
- [x] 3.2 Create a `handlePopstate(event)` function that: (a) reads `event.state` for `{ token, tab }`, falling back to `parsePath()` if `event.state` is `null`; (b) sets `isRestoringFromPopstate = true`; (c) updates `selectedToken.value` and `activeTab.value` to the restored values; (d) sets `isRestoringFromPopstate = false`.
- [x] 3.3 In `onMounted`, register the `popstate` listener: `window.addEventListener('popstate', handlePopstate)`.
- [x] 3.4 Add an `onUnmounted` hook that removes the listener: `window.removeEventListener('popstate', handlePopstate)`.

## 4. Handle conversation-switch tab reset

- [x] 4.1 In the `watch(selectedToken)` watcher, when `oldToken` is truthy and `activeTab` is reset to `'overview'`, ensure only one history entry is pushed for the combined token + tab change by relying on Vue's synchronous batching (the `watch([selectedToken, activeTab])` watcher fires once with final values). Verify this works correctly; if not, wrap the `activeTab` reset in `nextTick` and adjust accordingly.

## 5. Store state on replaceState during mount

- [x] 5.1 Ensure the `replaceState` call during `onMounted` passes `{ token, tab }` as the state object so the initial history entry also carries state for `popstate` fallback consistency.

## 6. Verification

- [x] 6.1 Manually verify: navigate from conversation A to conversation B, press Back — app returns to conversation A with the correct tab.
- [x] 6.2 Manually verify: switch from "overview" tab to "media" tab, press Back — app returns to "overview" tab in the same conversation.
- [x] 6.3 Manually verify: press Back then Forward — app restores the forward state correctly.
- [x] 6.4 Manually verify: refresh the page — no extra history entry is created, and the current conversation/tab is restored.
- [x] 6.5 Manually verify: the initial page load on a deep link (e.g. `/apps/talk_browser/{token}/file`) still works correctly.

## 7. QA Testing

- [x] 7.1 Build the app (`npm run build`) and sync to the Docker container (`./sync-app.sh`)
- [x] 7.2 Navigate between conversations and tabs, then press the browser Back button and verify it returns to the previous state
- [x] 7.3 Press the Forward button and verify it navigates forward correctly
- [x] 7.4 Refresh the page and verify the current state is preserved
- [x] 7.5 Verify that rapid Back/Forward clicking doesn't cause errors or inconsistent state

## 8. Version Bump

- [x] 8.1 Bump the version in `appinfo/info.xml` (increment patch, minor, or major as appropriate for this change)
- [x] 8.2 Ensure `package.json` version matches `appinfo/info.xml`
