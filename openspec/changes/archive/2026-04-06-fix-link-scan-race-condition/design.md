## Context

The `useSharedItems` composable in `talk_browser/src/composables/useSharedItems.js` provides per-tab data loading for shared items. For the "links" tab, `loadLinks()` scans the full chat history page-by-page in a `while (!done)` loop, updating `items` reactively after each page.

When the user switches conversations, `App.vue` calls `store.reset()` on every tab store (line 315-317), clearing reactive state. However, if `loadLinks()` is mid-loop, the async loop continues fetching pages for the old conversation and overwrites `items.value` and `linkMap.value` with stale data after `reset()` has cleared them. There is no mechanism to signal the running loop to stop.

The composable instances are created once per tab type at setup time (line 269-274 of `App.vue`) and reused across conversation switches, so the problem is inherent to the current architecture.

## Goals / Non-Goals

**Goals:**
- Cancel any in-progress `loadLinks()` scan when `reset()` is called or a new `load()` is initiated.
- Prevent stale data from a previous conversation being written to reactive state after a conversation switch.
- Ensure at most one `loadLinks()` loop is active per composable instance at any time.

**Non-Goals:**
- Refactoring the non-link shared items loading (pagination via `fetchSharedItems` — those are single-page fetches with no loop).
- Aborting in-flight HTTP requests at the network level (e.g. `AbortController` on `fetch`). The loop-level cancellation is sufficient since each page fetch is small.
- Changing the public API of `useSharedItems` (the returned object shape stays the same).

## Decisions

### Decision 1: Generation counter for cancellation

**Choice:** Use a monotonically incrementing integer (`scanGeneration`) rather than an `AbortController` or boolean flag.

**Rationale:** A generation counter is the simplest approach that handles all race conditions:
- `reset()` and `load()` both increment the counter.
- At the top of each loop iteration, the loop compares its captured generation to the current value. If they differ, it exits immediately without writing state.
- No need to manage `AbortController` lifecycle or worry about `AbortSignal` compatibility across the HTTP layer.

**Alternatives considered:**
- `AbortController`: More complex, would require threading the signal through `fetchMessages()`. Network-level abort is a non-goal for this fix.
- Boolean `cancelled` flag: Works but is more error-prone with multiple rapid switches — a new scan could clear the flag that an older scan is checking. The generation counter handles N concurrent cancellations cleanly.

### Decision 2: Guard placement — top of loop before state writes

**Choice:** Check the generation counter at the top of each `while` iteration (before calling `fetchMessages`) and again before writing to `items.value` / `linkMap.value`.

**Rationale:** Two check points ensure:
1. We don't start unnecessary network requests for a cancelled scan.
2. Even if a fetch was already in-flight when cancellation occurred, we don't write the results to state.

### Decision 3: Scope — internal refactor only

**Choice:** No changes to the composable's public API. `scanGeneration` is an internal implementation detail.

**Rationale:** `App.vue` already calls `reset()` on conversation switch. The fix makes `reset()` actually effective for long-running scans without requiring any caller changes.

## Risks / Trade-offs

- **[Risk] Abandoned loop leaves loading state inconsistent** → Mitigation: When the loop detects a generation mismatch, it returns early without touching `loading.value`. The new `load()` or `reset()` that incremented the generation is responsible for setting the correct loading state.
- **[Risk] In-flight HTTP request still completes after cancellation** → Accepted trade-off. The response is simply discarded. Network-level cancellation is a non-goal and adds complexity for minimal benefit (each page fetch is fast).
