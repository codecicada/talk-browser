## ADDED Requirements

### Requirement: OG metadata fetch is gated by viewport visibility

The `LinkList` component SHALL only initiate an OG metadata fetch (`fetchOgMeta`) for a link item when that item's DOM element intersects (or is about to intersect) the visible viewport. Items that are off-screen MUST NOT trigger a fetch until they become visible.

#### Scenario: Item scrolls into view
- **WHEN** a link list item's `<li>` element enters the viewport (or the 200 px prefetch margin)
- **THEN** the system SHALL enqueue an OG metadata fetch for that item's URL (if not already fetched or in-flight)

#### Scenario: Item is off-screen on mount
- **WHEN** the `LinkList` component mounts with 100 link items and only 8 are visible in the viewport
- **THEN** the system SHALL initiate OG metadata fetches only for the ~8 visible items (plus any within the rootMargin), NOT for all 100

#### Scenario: Item already has cached metadata
- **WHEN** a link item scrolls into view and its URL already has OG metadata in the local `ogMeta` map
- **THEN** the system SHALL NOT issue a duplicate fetch request

### Requirement: Concurrent OG metadata requests are limited

The system SHALL enforce a maximum concurrency limit on simultaneous in-flight `fetchOgMeta` requests. The default limit SHALL be 4. When the limit is reached, additional requests MUST be queued and processed in FIFO order as in-flight requests complete.

#### Scenario: Concurrency cap reached
- **WHEN** 4 OG metadata requests are in-flight and a 5th item scrolls into view
- **THEN** the 5th request SHALL be queued and SHALL NOT be sent until one of the 4 in-flight requests completes

#### Scenario: In-flight request completes with pending queue
- **WHEN** an in-flight OG metadata request completes (success or failure) and there are queued requests waiting
- **THEN** the system SHALL immediately dequeue and initiate the next pending request

#### Scenario: All visible items processed within limit
- **WHEN** only 3 items are visible and no other requests are in-flight
- **THEN** all 3 fetches SHALL be initiated immediately without queuing

### Requirement: Observer is cleaned up on component destroy

The `LinkList` component SHALL disconnect its `IntersectionObserver` and clear any pending fetch queue when the component is destroyed.

#### Scenario: Component unmounts with pending requests
- **WHEN** the `LinkList` component is destroyed while OG metadata requests are queued or in-flight
- **THEN** the `IntersectionObserver` SHALL be disconnected, and no new queued requests SHALL be initiated (already in-flight requests may complete naturally)

#### Scenario: Component unmounts cleanly
- **WHEN** the `LinkList` component is destroyed after all fetches have completed
- **THEN** the `IntersectionObserver` SHALL be disconnected and no memory leaks SHALL occur from retained observer references

### Requirement: Observer re-observes after filtered list changes

When the `filtered` computed property changes (due to search input or sort order change), the system SHALL observe all newly rendered `<li>` elements so that items entering the viewport after a filter/sort change are still lazily fetched.

#### Scenario: User searches and new items appear
- **WHEN** the user types a search query that changes the filtered list, causing new `<li>` elements to render
- **THEN** the system SHALL observe the new elements, and any that are immediately visible SHALL have their OG metadata fetched (subject to the concurrency limit)

#### Scenario: User clears search
- **WHEN** the user clears the search field, restoring the full unfiltered list
- **THEN** the system SHALL observe all rendered `<li>` elements, and only those visible in the viewport (plus rootMargin) SHALL trigger OG metadata fetches

### Requirement: Prefetch margin provides look-ahead

The `IntersectionObserver` SHALL be configured with a `rootMargin` of at least `200px` in the block (vertical) direction so that items slightly below the visible viewport begin fetching before the user scrolls to them.

#### Scenario: Item is 150 px below viewport
- **WHEN** a link list item is 150 px below the bottom edge of the visible viewport
- **THEN** the system SHALL treat it as intersecting and enqueue its OG metadata fetch
