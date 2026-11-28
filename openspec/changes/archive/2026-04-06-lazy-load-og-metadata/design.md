## Context

`LinkList.vue` renders shared links extracted from Nextcloud Talk chat history. Each item can display an OG (OpenGraph) title, description, and thumbnail fetched from a server-side proxy at `/apps/talk_browser/api/og-meta`.

Currently, `prefetchOgMeta()` iterates over *all* filtered items and fires a `fetchOgMeta()` call for each unique URL immediately — either on `mounted` or whenever the `filtered` computed property changes. The only deduplication is an in-flight `Set` (`ogMetaFetching`) that prevents the same URL from being requested twice concurrently.

For a conversation with hundreds of shared links, this means hundreds of concurrent HTTP requests the moment the component mounts or when the user types a search query that matches many items. This saturates the browser's per-origin connection limit (~6 for HTTP/1.1), starves other network activity, and can overload or time-out the server-side OG proxy.

## Goals / Non-Goals

**Goals:**
- Fetch OG metadata only for link items that are visible (or about to become visible) in the scrollable viewport.
- Limit the number of concurrent in-flight OG metadata requests to a configurable cap (default 4).
- Maintain the existing UX contract: titles and descriptions still appear once loaded, images still fall back to the SVG icon on error.
- Clean up observers and pending request state when the component is destroyed.

**Non-Goals:**
- Server-side changes to the `/api/og-meta` proxy (caching, rate-limiting, etc.).
- Persistent client-side caching of OG metadata across page loads (e.g. IndexedDB).
- Prefetching metadata for items *not yet rendered* (virtual scrolling / windowing).
- Changing the OG image thumbnail loading strategy — the `<img loading="lazy">` attribute already handles that natively.

## Decisions

### 1. IntersectionObserver for visibility gating

**Choice:** Use a single `IntersectionObserver` instance attached to the `<ul>` scroll container, observing each `<li>` element.

**Rationale:** `IntersectionObserver` is performant (runs off the main thread), has full browser support for Nextcloud's target matrix, and avoids scroll-event listeners with manual bounding-rect calculations.

**Alternatives considered:**
- *Scroll event + getBoundingClientRect*: More code, worse performance, requires manual debouncing.
- *Vue virtual scroller*: Overkill for this use case and introduces a heavyweight dependency.

### 2. Concurrency limiter as a simple queue

**Choice:** Implement a lightweight promise-based concurrency limiter directly in the component (or a small composable/utility). When a slot opens, dequeue the next pending URL.

**Rationale:** The limiter only needs to manage `fetchOgMeta` calls within this component; a full p-queue library is unnecessary. A ~20-line class/function keeps the dependency footprint zero.

**Alternatives considered:**
- *p-limit / p-queue npm package*: Works but adds an external dependency for trivial logic.
- *Request batching (send multiple URLs in one request)*: Requires server-side changes, which is a non-goal.

### 3. Default concurrency limit of 4

**Choice:** Allow at most 4 simultaneous `fetchOgMeta` requests.

**Rationale:** Balances fast metadata population against browser connection limits. With 6 connections per origin (HTTP/1.1), reserving 2 for other app traffic is reasonable. The value is defined as a constant for easy tuning.

### 4. Observer rootMargin for prefetch-ahead

**Choice:** Use `rootMargin: '200px 0px'` so items 200 px below the visible viewport start fetching before they scroll into view.

**Rationale:** Provides a smoother experience — metadata is often ready by the time the user scrolls to an item — without being so aggressive that it defeats lazy loading.

### 5. Remove the `filtered` watcher

**Choice:** Remove the `watch: { filtered }` handler and the `mounted` call to `prefetchOgMeta`. The observer handles everything.

**Rationale:** The watcher was the source of the thundering-herd problem. With the observer in place, items are fetched on visibility, regardless of how the filtered list changes.

## Risks / Trade-offs

- **[Metadata appears slightly later for fast scrollers]** → The 200 px rootMargin prefetch-ahead mitigates this. Users on fast connections will rarely notice; on slow connections the current behaviour is already slow.
- **[Observer must be reconnected when items change]** → When `filtered` changes (search/sort), existing `<li>` elements may be removed/reordered by Vue. The observer needs to re-observe new elements. This is handled by a `watch` on `filtered` that disconnects and re-observes, or by using a `MutationObserver` / `v-observe` directive approach. The simpler approach is a `$nextTick` callback after `filtered` changes.
- **[Component destroy without cleanup]** → `beforeDestroy` must call `observer.disconnect()` and clear the pending queue to avoid orphaned callbacks. Straightforward to implement.
