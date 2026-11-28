## Why

The link scanning in `useSharedItems.js` fetches the entire chat history synchronously — 200 messages per page with no page limit and no cancellation mechanism. For active conversations with thousands of messages, this triggers dozens of sequential HTTP requests, continuous CPU usage for URL regex matching, and constant reactive updates, all blocking the composable until the full history is exhausted. Users have no way to stop the scan or control its depth.

## What Changes

- Introduce a configurable maximum page limit for link scanning (default: 3 pages / ~600 messages) instead of scanning the entire history.
- After the initial scan completes, expose a "Scan more" action that fetches the next batch of pages on demand, enabling progressive loading.
- Add an `AbortController`-based cancellation mechanism so navigating away or switching tabs stops in-flight requests.
- Update `LinkList.vue` to show a "Scan more" button when additional history is available but not yet scanned.

## Capabilities

### New Capabilities
- `link-scan-depth`: Configurable depth-limited link scanning with progressive "scan more" loading and request cancellation.

### Modified Capabilities

## Impact

- **Code**: `talk_browser/src/composables/useSharedItems.js` (core scanning loop), `talk_browser/src/components/LinkList.vue` (UI for scan-more action).
- **APIs**: No backend API changes — same `fetchMessages` endpoint, just fewer calls per interaction.
- **UX**: Links tab loads faster and stops consuming resources after the configured page limit. Users can explicitly request deeper scans.
- **Dependencies**: None added.
