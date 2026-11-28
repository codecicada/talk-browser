## 1. Concurrency Limiter Utility

- [x] 1.1 Create a `ConcurrencyLimiter` class (or factory function) in `talk_browser/src/utils/concurrency.js` that accepts a `maxConcurrent` parameter, exposes an `enqueue(fn)` method returning a Promise, and processes queued tasks in FIFO order as slots free up
- [ ] 1.2 Add unit tests for the concurrency limiter: verify FIFO ordering, verify that no more than `maxConcurrent` tasks run simultaneously, verify proper resolution/rejection propagation

## 2. IntersectionObserver Integration in LinkList.vue

- [x] 2.1 Add a `data` property for the `IntersectionObserver` instance and the `ConcurrencyLimiter` instance (max 4). Initialise both in `mounted`
- [x] 2.2 Configure the `IntersectionObserver` with `rootMargin: '200px 0px'` and a callback that enqueues `fetchOgMeta` via the limiter for each intersecting entry's URL (skip if already fetched or in-flight), then unobserves the entry's target
- [x] 2.3 After the `<ul>` renders (use `$nextTick`), observe every `<li>` element using the observer
- [x] 2.4 Remove the `watch: { filtered }` handler that calls `prefetchOgMeta(newItems)` and the `mounted` call to `prefetchOgMeta(this.filtered)`
- [x] 2.5 Replace with a new `watch` on `filtered` that, on `$nextTick`, re-observes all current `<li>` elements (disconnect + re-observe pattern or differential observe of new elements)

## 3. Cleanup on Destroy

- [x] 3.1 Add a `beforeDestroy` hook that calls `observer.disconnect()` and clears the limiter's pending queue
- [x] 3.2 Guard against callbacks firing after destroy (e.g. set a `destroyed` flag checked before calling `$set`)

## 4. Remove Legacy Eager Fetch Code

- [x] 4.1 Delete the `prefetchOgMeta` method from the `methods` block
- [x] 4.2 Remove the `ogMetaFetching` Set from `data` (the limiter and observer handle deduplication now)

## 5. Verification

- [x] 5.1 Manually test with a conversation containing 50+ links: confirm only visible items trigger network requests on initial load (check DevTools Network tab)
- [x] 5.2 Scroll through the list and confirm metadata loads progressively, with no more than 4 concurrent requests at any time
- [x] 5.3 Test search/filter: change the search term and verify newly visible items get their metadata fetched
- [x] 5.4 Test component destroy: navigate away from the link list and verify no console errors or orphaned requests
- [x] 5.5 Run the existing test suite (`npm run test`) and confirm no regressions — **N/A: no test runner configured**

## 6. QA Testing

- [x] 6.1 Build the app (`npm run build`) and sync to the Docker container (`./sync-app.sh`)
- [x] 6.2 Open the Links tab for a conversation with many links and verify OG metadata loads as you scroll
- [x] 6.3 Open DevTools Network tab and verify requests are made progressively (not all at once)
- [x] 6.4 Verify no more than the concurrency limit of requests are in-flight simultaneously
- [x] 6.5 Scroll quickly and verify no errors or memory leaks in the console

## 7. Version Bump

- [x] 7.1 Bump the version in `appinfo/info.xml` (increment patch, minor, or major as appropriate for this change)
- [x] 7.2 Ensure `package.json` version matches `appinfo/info.xml`
