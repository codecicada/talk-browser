# load-error-retry Specification

## Purpose

Defines how a tab recovers from a failed load: Retry repeats the step that failed, and a failed load leaves the store able to fetch again, so a load error is never a dead end.

## Requirements

### Requirement: Retry repeats the failed load step
`useSharedItems` SHALL expose `retry()`. It MUST clear `error` and repeat the step that failed: the first load, or the next page from the saved cursor for `loadMore()` and `scanMore()`. The "Could not load content" Retry button in `App.vue` MUST call the active store's `retry()`.

#### Scenario: Retry after a failed first load fetches again
- **GIVEN** the first load of a tab failed
- **WHEN** the user presses Retry
- **THEN** the API is called again and the result replaces the error

#### Scenario: Retry after a failed loadMore fetches the same page
- **GIVEN** a `loadMore()` from cursor 50 failed
- **WHEN** `retry()` runs
- **THEN** the next request uses cursor 50 and its items are appended

#### Scenario: Retry after a failed scanMore continues from the same cursor
- **GIVEN** a `scanMore()` from cursor 98 failed
- **WHEN** `retry()` runs
- **THEN** the next scan starts from cursor 98

### Requirement: A failed load leaves the store retryable
A failed first load MUST leave `loaded` `false`, so a later `load()` fetches again. A failed `scanMore()` MUST restore `hasMore`, so "Scan more history" comes back once the error is cleared.

#### Scenario: load() fetches again after a failed first load
- **GIVEN** the first load failed and set `error`
- **WHEN** `load()` runs again
- **THEN** the API is called again

#### Scenario: A failed scanMore restores hasMore
- **GIVEN** a link scan stopped at the page limit with `hasMore` `true`
- **WHEN** `scanMore()` fails
- **THEN** `hasMore` is `true` again
