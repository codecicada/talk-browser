---
slug: fix-link-list-og-races
title: Stop LinkList fetching OG data twice and leaking blob URLs
created: 2026-11-28
source: test batch of 2026-11-28; found by add-component-tests (PR #16), which marks them as it.todo; checked in source on main after PR #16 merged
---

## Why

`talk_browser/src/components/LinkList.vue` fetches OG metadata for rows that
scroll into view and OG images for every row. It counts a row as fetched only
once its fetch resolves. Every change to `filtered` re-observes all rows and
prefetches images again. `filtered` changes whenever the link scan adds a page
of links (up to 3 per scan), and when OG metadata arrives while the list is
sorted by name or filtered by a search, since both read the OG title. So
fetches still in flight are started again.

1. **OG metadata fetched twice.** The `filtered` watcher calls `_reobserve()`
   (`LinkList.vue:166`), which observes every row again (lines 206-211).
   `_onIntersect` skips a row only when `this.ogMeta[item.url]` is defined
   (line 221). A row whose first `fetchOgMeta` is still queued or running is
   undefined there, so it is enqueued a second time (line 222).
2. **Blob URL replaced without being revoked.** `prefetchOgImages` skips a row
   only when `ogBlobUrls[item.id]` is defined or `ogFailed[item.id]` is set
   (lines 240-241). The watcher calls it on every `filtered` change
   (line 168), so a row whose image is still loading gets a second
   `fetchOgImage`. When both resolve, the second `$set` (line 245) replaces the
   first blob URL, which is never revoked.
3. **Blob for a row that left the list kept until destroy.** The watcher
   revokes blob URLs only for rows that were in `oldItems` and have one
   already (lines 158-164). An image that resolves after its row left
   `filtered` is stored anyway (line 245) and freed only in `beforeDestroy`
   (lines 195-197).
4. **Blob that resolves after destroy is never revoked.** The `_destroyed`
   guard returns without revoking the blob URL it was handed (line 244).

PR #16 recorded 1-3 as `it.todo` in
`talk_browser/tests/js/components/LinkList.test.js` (lines 125, 169 and
170):

- `does not fetch a row twice while its first fetch is pending`
- `does not start a second image fetch for a row whose first fetch is pending`
- `revokes a blob URL that resolves after its row left the list`

## What

- Track fetches in flight: a non-reactive `Set` of URLs for OG metadata and of
  ids for OG images, set before the fetch and cleared when it settles. Skip
  rows in either set.
- When an image resolves, store it only if its row is still in `filtered` and
  the component is alive; otherwise revoke it at once. If a blob URL is
  already stored for the row, revoke the new one.
- Turn the three `it.todo` tests into real tests that fail before the fix, and
  add one for item 4.

## Open questions

- Should `_reobserve()` observe only rows without OG metadata, instead of
  every row? That also cuts observer work on long lists.
- Prefetch images only for visible rows, as metadata already is? That changes
  network use, so it may belong in its own change.
- Spec home: no capability covers OG fetching in the list today. PR #16 added
  only a CI-level requirement ("Vue components have component tests" in
  `ci-cd-pipeline`), so this likely needs a new capability.
