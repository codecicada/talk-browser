# Design

## Context

See proposal.md - Why. In `LinkList.vue`:
- `_onIntersect` skips a row only when `ogMeta[item.url]` is defined, so a row whose `fetchOgMeta` is queued or running is enqueued again after `_reobserve()`.
- `prefetchOgImages` skips a row only when `ogBlobUrls[item.id]` or `ogFailed[item.id]` is set, so a `filtered` change during an image fetch starts a second one; the second `$set` drops the first blob URL unrevoked.
- An image resolving after its row left `filtered` is stored until `beforeDestroy`; one resolving after destroy returns early and is never revoked.
`filtered` changes on each link-scan page and, when sorted by name or searched, on each OG title that arrives.

## Decision 1: Non-reactive in-flight sets

**Decision.** `created()` adds `this._ogMetaPending` (`Set` of URLs) and `this._ogImagePending` (`Set` of ids). A fetch adds its key before starting and deletes it when it settles (`finally`). `_onIntersect` and `prefetchOgImages` skip keys in either the stored maps or the pending sets. `_reobserve()` observes only rows whose URL has no `ogMeta` entry and is not pending.

**Consequences.**
- One metadata and one image request per row, whatever the number of `filtered` changes.
- Long lists observe fewer rows once metadata has arrived.
- The sets are not reactive, so they trigger no re-render.

**Alternatives.**
- *Store a placeholder in `ogMeta` while pending:* reactive, so it re-sorts and re-filters the list and shows an empty title state.
- *Keep the promise per key:* more state for no extra behaviour.

## Decision 2: Keep a resolved blob only when it still has a home

**Decision.** When `fetchOgImage` resolves, the blob URL is stored only if `!this._destroyed`, the row id is still in `filtered`, and `ogBlobUrls[id]` is undefined. Otherwise `URL.revokeObjectURL` runs on it at once. A rejected fetch sets `ogFailed` only under the same alive-and-shown check, so a row that returns retries.

**Consequences.**
- Duplicate, late and post-destroy blobs never leak. With Decision 1 a duplicate cannot start; the stored-blob check is a backstop.
- A row that leaves and later re-enters `filtered` fetches its image again.

**Alternatives.**
- *Cancel the request on row removal:* `fetchOgImage` has no abort signal; revoking is enough to free the blob.
