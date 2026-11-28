## Why

The `loadLinks()` function in `useSharedItems.js` iterates through the entire chat history in a `while (!done)` loop with no cancellation mechanism. When the user switches conversations mid-scan, `reset()` clears the reactive state but the in-flight loop continues fetching pages for the previous conversation and writes stale data back, overwriting the freshly cleared state. Multiple concurrent loops can also accumulate if the user switches conversations rapidly.

## What Changes

- Add a cancellation token / abort mechanism to the `loadLinks()` while-loop so that switching conversations (or calling `reset()`) stops any in-progress scan immediately.
- Guard each loop iteration so that if the conversation token has changed, the loop exits without mutating shared state.
- Ensure only one `loadLinks()` scan runs at a time per composable instance — a new scan cancels the previous one before starting.

## Capabilities

### New Capabilities
- `link-scan-cancellation`: Ability to cancel an in-progress link scan loop when the conversation changes or `reset()` is called, preventing stale data writes and concurrent loop accumulation.

### Modified Capabilities

## Impact

- **Code**: `talk_browser/src/composables/useSharedItems.js` — the `loadLinks()` function, `reset()` function, and potentially the `load()` entry point.
- **Behaviour**: No user-facing API changes. The fix is internal; links will still load progressively, but switching conversations will now cleanly abandon the old scan instead of allowing it to corrupt state.
- **Risk**: Low. The change is isolated to one composable and does not affect the shared-items API contract or other tab types.
