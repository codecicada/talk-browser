## Context

The `useSharedItems` composable provides data for each tab in the Talk Browser sidebar. For the "links" tab, `loadLinks()` scans the full chat history via sequential `fetchMessages` calls (200 messages/page), extracting URLs with a regex and building a deduplicated link map. The scan runs unbounded — it loops `while (!done)` until the API signals no more messages.

This works acceptably for short conversations but degrades badly for active ones: a 5,000-message conversation triggers ~25 sequential HTTP requests with regex processing on every message and a reactive `items.value` update after each page. There is no cancellation, no depth limit, and no way for the user to interrupt.

**Constraints:**
- No backend API changes — the fix is purely client-side.
- Must remain compatible with the existing `fetchMessages` / `extractUrls` pipeline.
- Progressive display of links (updating after each page) must be preserved.

## Goals / Non-Goals

**Goals:**
- Limit the default link scan to a small, fixed number of pages so the initial load is fast and bounded.
- Provide a user-triggered "scan more" mechanism to progressively load deeper history.
- Cancel in-flight requests when the user navigates away or resets the composable.

**Non-Goals:**
- Server-side link indexing or caching (would eliminate scanning entirely but requires backend work).
- Persisting scan depth preferences across sessions (simple default is sufficient for now).
- Changing the scanning logic for non-link tabs (media, files, audio) — those use `fetchSharedItems`, not `fetchMessages`.

## Decisions

### 1. Page-limited scanning with a constant default

**Decision:** Introduce a `MAX_LINK_SCAN_PAGES` constant (default: 3, covering ~600 messages). The `loadLinks` loop counts pages and stops at the limit instead of scanning until `result.done`.

**Rationale:** A constant is simple, requires no UI for configuration, and immediately bounds the worst case. 3 pages covers a meaningful amount of recent history without excessive requests.

**Alternative considered:** A user-configurable setting in the app — rejected as over-engineering for the initial fix. The constant can be promoted to a setting later if needed.

### 2. Expose `hasMore` + `scanMore()` for progressive loading

**Decision:** When scanning stops due to the page limit (not because history is exhausted), set `hasMore.value = true` and store the cursor. Expose a new `scanMore()` function (distinct from `loadMore()`) that resumes scanning from where it left off, again bounded by `MAX_LINK_SCAN_PAGES` pages.

**Rationale:** Reusing the existing `hasMore` / `loadingMore` refs keeps the composable API surface small. The `LinkList.vue` component already has a loading indicator — adding a "Scan more" button next to it is straightforward.

**Alternative considered:** Automatically scanning the next batch on scroll — rejected because link scanning is expensive and should be explicit user intent.

### 3. AbortController for cancellation

**Decision:** Create an `AbortController` at the start of `loadLinks` / `scanMore` and pass its signal to `fetchMessages`. On `reset()` or a new `load()` call, abort any in-flight controller.

**Rationale:** Without cancellation, navigating away mid-scan leaves orphaned requests that waste bandwidth and may update stale state. `AbortController` is the standard browser API for this.

## Risks / Trade-offs

- **[Users see fewer links initially]** With only 3 pages scanned, older links won't appear until the user clicks "Scan more." This is an acceptable trade-off: most users care about recent links, and the scan-more button makes deeper history accessible.
  Mitigation: The default of 3 pages (~600 messages) covers the recent activity window for most conversations.

- **[AbortError handling]** Aborting fetch requests throws `AbortError` which must be caught and silently ignored (not displayed as a user-facing error).
  Mitigation: Catch `AbortError` by name in the try/catch and skip the error assignment.

- **[Duplicate link map entries across scan batches]** The `linkMap` persists across `scanMore` calls, so deduplication is preserved. No risk here, but worth noting as a correctness invariant.
