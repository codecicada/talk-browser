## 1. Composable: Bounded scanning and cancellation

- [x] 1.1 Add `MAX_LINK_SCAN_PAGES` constant (default: 3) at the top of `useSharedItems.js`
- [x] 1.2 Add an `AbortController` ref and wire it into `loadLinks` — create a new controller on each call and pass its signal to `fetchMessages`
- [x] 1.3 Refactor the `loadLinks` while-loop to count pages and break at `MAX_LINK_SCAN_PAGES`, setting `hasMore = true` when the limit is reached before history is exhausted
- [x] 1.4 Implement `scanMore()` function that resumes scanning from the stored cursor, bounded by `MAX_LINK_SCAN_PAGES` pages, reusing the existing `linkMap` and `loadingMore` ref
- [x] 1.5 Update `reset()` to call `abort()` on the active controller, cancelling any in-flight requests
- [x] 1.6 Update `load()` to abort any existing controller before starting a new scan
- [x] 1.7 Catch `AbortError` by name in try/catch blocks so cancelled requests do not set `error.value`
- [x] 1.8 Export `scanMore` from the composable's return object

## 2. API layer: Signal support

- [x] 2.1 Update `fetchMessages` in `src/api/talk.js` to accept an optional `signal` parameter and pass it to the underlying HTTP request

## 3. UI: Scan-more button in LinkList

- [x] 3.1 Add `hasMore` and `loadingMore` props to `LinkList.vue`
- [x] 3.2 Add a "Scan more" `NcButton` below the link list, visible when `hasMore` is `true` and `loadingMore` is `false`
- [x] 3.3 Show a loading indicator in place of the button when `loadingMore` is `true`
- [x] 3.4 Emit a `scan-more` event when the button is clicked, and wire the parent to call `scanMore()`

## 4. Testing and verification

- [x] 4.1 Manually verify: short conversation (< 3 pages) scans fully, `hasMore` is false, no "Scan more" button shown
- [x] 4.2 Manually verify: long conversation stops at 3 pages, "Scan more" button appears, clicking it loads the next batch
- [x] 4.3 Manually verify: switching conversations mid-scan cancels requests without errors

## 5. QA Testing

- [x] 5.1 Build the app (`npm run build`) and sync to the Docker container (`./sync-app.sh`)
- [x] 5.2 Open a conversation with many messages and verify link scanning stops after the page limit
- [x] 5.3 Click the "Scan more" button and verify additional links are loaded
- [x] 5.4 Switch conversations and verify scanning resets and cancels properly
- [x] 5.5 Verify the scan progress indicator shows accurate status

## 6. Version Bump

- [x] 6.1 Bump the version in `appinfo/info.xml` (increment patch, minor, or major as appropriate for this change)
- [x] 6.2 Ensure `package.json` version matches `appinfo/info.xml`
