# Design

## Context

See proposal.md - Why. `App.vue`'s `selectedToken` watcher calls `reset()` on every tab store. In `useSharedItems.js`:
- `load()` and `loadMore()` call `fetchSharedItems` with no abort signal and never re-check the token, so a late response writes conversation A's items and `loaded = true` after the reset.
- `load()` returns from its `catch` on abort, but its `finally` still sets `loaded = true`, so the Links tab of conversation B never loads.
- The `link-scan-cancellation` spec already requires a generation counter, but the code only uses an `AbortController`.
No test covers the composables.

## Decision 1: Generation counter plus abort signal for every load

**Decision.** The composable keeps `scanGeneration` and one `AbortController`. `reset()`, `load()`, `loadMore()` and `scanMore()` each increment the generation and abort the previous controller; the three loaders then capture `{ gen, token, signal }`. After every await and before every state write, a loader checks `gen === scanGeneration && token === tokenRef.value`; on mismatch it returns without writing. `finally` clears `loading`/`loadingMore` only while the generation is current, and sets `loaded` only when the load completed (success, empty or error), never on abort. `fetchSharedItems` gains an optional fifth parameter `signal`, forwarded to axios like `fetchMessages` already does; existing callers are unaffected.

**Consequences.**
- Stale results are dropped even if a response ignores the abort.
- Aborting saves the bandwidth of stale requests.
- Code matches the existing generation-counter requirement again.

**Alternatives.**
- *Generation counter only:* correct, but stale requests keep downloading.
- *Abort signals only:* a response that races the abort, or an error path like the current `finally`, can still write.

## Decision 2: happy-dom per test file, API module mocked

**Decision.** `tests/js/useSharedItems.test.js` and `tests/js/useListBehavior.test.js` start with `// @vitest-environment happy-dom` and mock `src/api/talk.js` with `vi.mock`. Deferred promises drive the interleavings.

**Consequences.** Existing `node` tests are unchanged. One devDependency is added.

**Alternatives.** *Global `happy-dom` environment:* slows and changes the existing node tests. *jsdom:* heavier for the same need.
