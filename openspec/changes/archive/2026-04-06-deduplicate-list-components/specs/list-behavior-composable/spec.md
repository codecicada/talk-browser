## ADDED Requirements

### Requirement: Mixin provides shared list props

The `useListBehavior` mixin SHALL define the following props so that consuming components do not need to redeclare them: `items` (Array, default `[]`), `loading` (Boolean, default `false`), `loadingMore` (Boolean, default `false`), `hasMore` (Boolean, default `false`), `search` (String, default `''`), `sort` (String, default `'date-desc'`), `highlightId` (Number, default `null`).

#### Scenario: Component inherits shared props
- **WHEN** a component includes the `useListBehavior` mixin without declaring any of the shared props
- **THEN** the component SHALL accept all seven shared props with correct types and defaults

#### Scenario: Component adds extra props alongside mixin props
- **WHEN** a component declares additional props (e.g., `isVoice`, `objectType`) alongside the mixin
- **THEN** both the mixin props and the component-specific props SHALL be available

### Requirement: Mixin provides filtered computed property

The mixin SHALL provide a `filtered` computed property that filters `items` by the `search` prop and sorts via `sortItems()`. When `search` is non-empty, items SHALL be filtered by matching the search query (case-insensitive) against item names. If the component provides a `getSearchFields(item)` function in `listBehaviorOptions`, the mixin SHALL search across all returned strings instead of just the item name. Results SHALL be sorted using `sortItems(result, this.sort, nameExtractor)`.

#### Scenario: No search term
- **WHEN** `search` is an empty string
- **THEN** `filtered` SHALL return all items sorted by the current `sort` value

#### Scenario: Search term filters by name
- **WHEN** `search` is `"report"` and an item's name is `"Annual Report.pdf"`
- **THEN** the item SHALL be included in `filtered`

#### Scenario: Search term is case-insensitive
- **WHEN** `search` is `"REPORT"` and an item's name is `"annual report.pdf"`
- **THEN** the item SHALL be included in `filtered`

#### Scenario: Custom search fields via getSearchFields
- **WHEN** the component provides `getSearchFields(item)` returning `[item.url, item.title]` and `search` matches `item.url` but not the item name
- **THEN** the item SHALL be included in `filtered`

### Requirement: Mixin provides formatDate method

The mixin SHALL provide a `formatDate(timestamp)` method that converts a Unix timestamp (seconds) to a locale-formatted date string with year (numeric), month (short), and day (numeric).

#### Scenario: Format a Unix timestamp
- **WHEN** `formatDate(1700000000)` is called
- **THEN** it SHALL return a string formatted by `Date.toLocaleDateString` with `{ year: 'numeric', month: 'short', day: 'numeric' }`

### Requirement: Mixin provides getItemName method

The mixin SHALL provide a `getItemName(item)` method. By default it SHALL extract the name from `item.messageParameters?.file?.name` or `item.messageParameters?.object?.name`, falling back to `'Unknown'`. If the component provides a `getItemName(item)` function in `listBehaviorOptions`, the mixin SHALL use that function instead.

#### Scenario: Default name extraction from file
- **WHEN** `item.messageParameters.file.name` is `"photo.jpg"`
- **THEN** `getItemName(item)` SHALL return `"photo.jpg"`

#### Scenario: Default name extraction from object
- **WHEN** `item.messageParameters.file` is undefined and `item.messageParameters.object.name` is `"My Location"`
- **THEN** `getItemName(item)` SHALL return `"My Location"`

#### Scenario: Custom name extractor
- **WHEN** the component provides `getItemName(item)` returning `item.messageParameters?.file?.name ?? 'Audio'`
- **THEN** the mixin SHALL use the component's custom function

### Requirement: Mixin provides scrollToItem method

The mixin SHALL provide a `scrollToItem(id)` method that safely parses the id as an integer, finds the DOM element with `[data-id="<id>"]`, scrolls it into view with `{ behavior: 'smooth', block: 'center' }`, adds a highlight CSS class, and removes it after 2000ms. The highlight class name SHALL be configurable via `listBehaviorOptions.highlightClass`, defaulting to `'list-item--highlight'`.

#### Scenario: Scroll to a valid item
- **WHEN** `scrollToItem(42)` is called and an element with `data-id="42"` exists
- **THEN** the element SHALL be scrolled into view and the highlight class SHALL be added then removed after 2 seconds

#### Scenario: Invalid id is ignored
- **WHEN** `scrollToItem("abc")` is called
- **THEN** no error SHALL be thrown and no scrolling SHALL occur

#### Scenario: Missing element is ignored
- **WHEN** `scrollToItem(999)` is called and no element with `data-id="999"` exists
- **THEN** no error SHALL be thrown

### Requirement: Mixin provides highlight watcher and mounted hook

The mixin SHALL watch the `highlightId` prop and call `scrollToItem(id)` on `$nextTick` when it changes to a truthy value. On `mounted`, if `highlightId` is truthy, the mixin SHALL call `scrollToItem(highlightId)` on `$nextTick`.

#### Scenario: Highlight on prop change
- **WHEN** `highlightId` changes from `null` to `42`
- **THEN** `scrollToItem(42)` SHALL be called on the next tick

#### Scenario: Highlight on mount
- **WHEN** the component mounts with `highlightId` set to `42`
- **THEN** `scrollToItem(42)` SHALL be called on the next tick

#### Scenario: No scroll when highlightId is null
- **WHEN** `highlightId` changes to `null`
- **THEN** `scrollToItem` SHALL NOT be called

### Requirement: Mixin provides emptyTitle and emptyDescription computed properties

The mixin SHALL provide `emptyTitle` and `emptyDescription` computed properties. When `search` is non-empty, `emptyTitle` SHALL return `'No results for "{search}"'` and `emptyDescription` SHALL return `'Try a different search term'`. When `search` is empty, the mixin SHALL use `listBehaviorOptions.emptyNoun` for `emptyTitle` (e.g., `'No files yet'`) and `listBehaviorOptions.emptyAction` for `emptyDescription` (e.g., `'Share a file in this conversation to see it here'`).

#### Scenario: Empty state with search
- **WHEN** `search` is `"test"` and `filtered` is empty
- **THEN** `emptyTitle` SHALL be `'No results for "test"'` and `emptyDescription` SHALL be `'Try a different search term'`

#### Scenario: Empty state without search
- **WHEN** `search` is `""`, `filtered` is empty, and `emptyNoun` is `"files"`
- **THEN** `emptyTitle` SHALL be `'No files yet'` and `emptyDescription` SHALL use the configured `emptyAction` string

### Requirement: Global sr-only CSS utility class

A global `utilities.css` file SHALL define the `.sr-only` class with the standard screen-reader-only pattern (absolute positioning, 1px dimensions, overflow hidden, clip rect). It SHALL be imported once at the app entry point. Individual list components SHALL NOT define `.sr-only` in their scoped styles.

#### Scenario: sr-only class available globally
- **WHEN** any component template uses `class="sr-only"`
- **THEN** the element SHALL be visually hidden but accessible to screen readers

#### Scenario: No duplicate sr-only in components
- **WHEN** inspecting any list component's `<style scoped>` block
- **THEN** the `.sr-only` class SHALL NOT be present
