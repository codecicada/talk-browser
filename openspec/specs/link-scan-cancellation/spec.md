# link-scan-cancellation Specification

## Purpose

Defines how an in-flight link scan of a conversation is cancelled when the user switches conversation, so results from a stale scan never reach the view.

## Requirements

### Requirement: Link scan cancellation on conversation switch
The `loadLinks()` loop SHALL be cancelled when `reset()` is called. After cancellation, the loop MUST NOT write any further data to `items`, `linkMap`, `cursor`, or `hasMore`, and MUST NOT mark the tab as loaded. `App.vue` MUST call `reset()` on every tab store whenever the selected conversation changes, including to no conversation.

#### Scenario: User switches conversation while link scan is in progress
- **WHEN** `loadLinks()` is iterating through chat history for conversation A and `reset()` is called (due to switching to conversation B)
- **THEN** the in-progress loop for conversation A MUST stop before its next page fetch and MUST NOT update any reactive state after the reset

#### Scenario: Reset clears state even with active scan
- **WHEN** `reset()` is called while `loadLinks()` is awaiting a network response
- **THEN** the reactive state (`items`, `linkMap`, `cursor`, `hasMore`, `error`) MUST be cleared immediately by `reset()`, and when the pending network response resolves, the loop MUST discard the result without writing to state

#### Scenario: Cancelled scan leaves the Links tab loadable
- **GIVEN** a link scan for conversation A is awaiting a page
- **WHEN** `reset()` cancels it
- **THEN** `loading` and `loaded` are both `false`, and the next `load()` for conversation B starts a scan

#### Scenario: Leaving every conversation resets every store
- **GIVEN** conversation A is selected
- **WHEN** the selected token becomes empty (Back to the app's base path)
- **THEN** every tab store's `reset()` runs, the overview data, loading flag and error are cleared, and the highlighted item is cleared

### Requirement: Single active link scan per composable instance
The composable MUST ensure that at most one `loadLinks()` scan is running at any time. If `load()` is called while a previous scan is still in progress, the previous scan MUST be cancelled before the new one starts.

#### Scenario: Rapid consecutive load calls
- **WHEN** `load()` is called twice in quick succession for the same composable instance (e.g. due to rapid conversation switches)
- **THEN** only the second scan SHALL run to completion; the first scan MUST be cancelled and MUST NOT write stale data

#### Scenario: New load after reset starts fresh
- **WHEN** `reset()` is called followed by `load()` for a new conversation
- **THEN** the new `load()` SHALL start a fresh scan with an empty `linkMap` and the cancelled scan from the previous conversation MUST NOT interfere

### Requirement: Generation counter mechanism
The composable SHALL use a monotonically incrementing generation counter to detect cancellation. Each call to `reset()`, and each new `load()`, `loadMore()` or `scanMore()`, MUST increment the counter and abort the previous request's signal. Every load MUST compare its captured generation and conversation token against the current ones after each await and before each state write, and MUST pass its abort signal to the request. The `App.vue` overview fetch SHALL do the same.

#### Scenario: Generation mismatch stops the loop
- **WHEN** the loop's captured generation value differs from the current `scanGeneration` at the start of an iteration
- **THEN** the loop MUST exit immediately without fetching the next page or modifying reactive state

#### Scenario: Generation mismatch after fetch completes
- **WHEN** a page fetch completes but the generation counter has been incremented during the await
- **THEN** the loop MUST discard the fetched results and exit without writing to `items.value` or `linkMap.value`

#### Scenario: Shared items resolving after a conversation switch are dropped
- **GIVEN** a shared-items request for conversation A is pending
- **WHEN** `reset()` runs for conversation B, then A's response resolves
- **THEN** `items` stays empty, `loaded` stays `false`, and the next `load()` fetches B's items

#### Scenario: More items resolving after a conversation switch are dropped
- **GIVEN** a `loadMore()` request for conversation A is pending
- **WHEN** the token changes to B and `reset()` runs, then A's response resolves
- **THEN** `items`, `cursor` and `hasMore` keep their reset values

#### Scenario: Reset aborts the pending request
- **GIVEN** a request is pending with an abort signal
- **WHEN** `reset()` runs
- **THEN** that signal is aborted

#### Scenario: Overview resolving after a conversation switch is dropped
- **GIVEN** the overview request for conversation A is pending
- **WHEN** the user selects B, B's overview resolves, then A's overview resolves
- **THEN** B's overview stays shown, A's request signal is aborted, and A's `finally` leaves `overviewLoading` as B set it
