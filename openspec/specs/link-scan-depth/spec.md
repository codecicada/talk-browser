# link-scan-depth Specification

## Purpose

Defines how far the initial link scan reads back into chat history, and how the user loads older pages on demand.

## Requirements

### Requirement: Bounded initial link scan

The link scanning composable SHALL limit the initial scan to a maximum of `MAX_LINK_SCAN_PAGES` pages (default: 3) of chat history. When the page limit is reached before the chat history is exhausted, scanning SHALL stop and the composable SHALL indicate that more history is available.

#### Scenario: Short conversation scanned fully
- **WHEN** the conversation has fewer messages than `MAX_LINK_SCAN_PAGES` pages (e.g., 400 messages = 2 pages)
- **THEN** the scan completes normally, `hasMore` is `false`, and all links from the conversation are displayed

#### Scenario: Long conversation truncated at page limit
- **WHEN** the conversation has more messages than `MAX_LINK_SCAN_PAGES` pages (e.g., 5,000 messages)
- **THEN** the scan stops after `MAX_LINK_SCAN_PAGES` pages, `hasMore` is `true`, and only links from the scanned pages are displayed

### Requirement: Progressive scan-more loading

The composable SHALL expose a `scanMore()` function that resumes link scanning from the last cursor position. Each invocation of `scanMore()` SHALL scan at most `MAX_LINK_SCAN_PAGES` additional pages. The `LinkList.vue` component SHALL display a "Scan more" button when `hasMore` is `true` and scanning is not in progress.

#### Scenario: User requests deeper scan
- **WHEN** the user clicks the "Scan more" button
- **THEN** the composable fetches the next batch of up to `MAX_LINK_SCAN_PAGES` pages, appends newly found links to the existing list, and updates `hasMore` based on whether more history remains

#### Scenario: Scan-more exhausts remaining history
- **WHEN** the user clicks "Scan more" and the remaining history fits within `MAX_LINK_SCAN_PAGES` pages
- **THEN** all remaining links are appended, `hasMore` becomes `false`, and the "Scan more" button is hidden

#### Scenario: Scan-more button visibility during loading
- **WHEN** `scanMore()` is in progress (`loadingMore` is `true`)
- **THEN** the "Scan more" button is replaced by a loading indicator

### Requirement: Scan cancellation on reset

The composable SHALL cancel any in-flight `fetchMessages` requests when `reset()` is called or when a new `load()` is initiated. Cancelled requests SHALL NOT update the composable state or display errors to the user.

#### Scenario: User switches conversation during scan
- **WHEN** the user navigates to a different conversation while link scanning is in progress
- **THEN** the in-flight requests for the previous conversation are aborted, no stale links are added, and no error is shown

#### Scenario: Abort does not surface as error
- **WHEN** a fetch request is cancelled via `AbortController`
- **THEN** the `error` ref remains `null` and no error message is displayed
