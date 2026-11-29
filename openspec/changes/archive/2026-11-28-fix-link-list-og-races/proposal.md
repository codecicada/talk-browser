# Proposal

**TL;DR**
- `LinkList.vue` refetches OG metadata and images for rows whose first fetch is in flight.
- Duplicate, late and post-destroy OG images leak blob URLs.
- Track fetches in flight; revoke every unkept blob URL.

## Why

Each `filtered` change re-observes all rows and prefetches images again, but a row counts as fetched only once its fetch resolves.

## What Changes

- Non-reactive `Set`s track metadata (by URL) and image (by id) fetches in flight; such rows are skipped.
- `_reobserve()` observes only rows lacking metadata.
- A resolved image is kept only if the list is alive, its row is in `filtered` and has no blob; otherwise it is revoked.

## Capabilities

### New Capabilities
- `link-og-metadata`: OG data fetched once per row; blob URLs always revoked.

### Modified Capabilities

## Non-goals

- Prefetching images only for visible rows.

## Impact

`src/components/LinkList.vue`, `tests/js/components/LinkList.test.js`.
