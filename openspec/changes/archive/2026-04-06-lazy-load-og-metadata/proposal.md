## Why

In `LinkList.vue`, `prefetchOgMeta()` fires for every link item as soon as it appears in the filtered list. For conversations with hundreds of links, this creates a thundering herd of requests to the OG meta proxy — all issued concurrently with no batching, no concurrency limit, and no visibility gating. This saturates the browser's connection pool and can overload the server-side proxy, causing timeouts, failed fetches, and a sluggish UI.

## What Changes

- Replace the eager `prefetchOgMeta()` loop with an `IntersectionObserver` so OG metadata is only fetched when a link item scrolls into (or near) the viewport.
- Add a concurrency limiter (max 3–5 in-flight requests) so the browser and proxy are never overwhelmed, even when a user scrolls quickly through a long list.
- Remove the `filtered` watcher that triggers bulk fetches on every filter/sort change; the observer handles re-evaluation automatically.
- Clean up observers on component `beforeDestroy` to prevent leaks.

## Capabilities

### New Capabilities
- `lazy-og-fetch`: Visibility-gated, concurrency-limited OG metadata fetching for link list items.

### Modified Capabilities
<!-- No existing specs to modify. -->

## Impact

- **Code**: `talk_browser/src/components/LinkList.vue` — primary change site. The component's `mounted`, `watch`, and `prefetchOgMeta` logic will be rewritten.
- **APIs**: No changes to the server-side `/api/og-meta` endpoint; only client-side request scheduling is affected.
- **Dependencies**: No new npm packages required; `IntersectionObserver` is a native browser API supported by all Nextcloud-targeted browsers.
- **UX**: Users will see placeholder/skeleton states briefly while metadata loads on scroll, but overall perceived performance improves significantly for large link lists.
