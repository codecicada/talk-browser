## MODIFIED Requirements

### Requirement: Popstate events restore conversation and tab state
The app SHALL listen for `popstate` events on `window` and restore both the `selectedToken` and `activeTab` reactive state from the history entry when the user presses Back or Forward. Restoring a conversation SHALL NOT reset the restored tab to "overview"; only a conversation chosen in the picker opens on "overview".

#### Scenario: Back button returns to previous conversation
- **WHEN** the user navigates from conversation A to conversation B and then presses the browser Back button
- **THEN** the app SHALL restore conversation A and its associated tab, and the URL SHALL reflect `/apps/talk_browser/{tokenA}/{tab}`

#### Scenario: Back button returns to another conversation's non-overview tab
- **WHEN** the user views conversation A on the "media" tab, selects conversation B, and then presses the browser Back button
- **THEN** the app SHALL show conversation A on the "media" tab, and the URL SHALL reflect `/apps/talk_browser/{tokenA}/media`

#### Scenario: Back button returns to previous tab
- **WHEN** the user navigates from the "overview" tab to the "media" tab and then presses the browser Back button
- **THEN** the app SHALL restore the "overview" tab within the same conversation, and the URL SHALL reflect `/apps/talk_browser/{token}/overview`

#### Scenario: Forward button re-applies navigation
- **WHEN** the user presses Back and then presses the browser Forward button
- **THEN** the app SHALL restore the state that was active before Back was pressed

#### Scenario: Forward button returns to another conversation's tab
- **WHEN** the user views conversation B on the "file" tab, presses Back to conversation A, and then presses the browser Forward button
- **THEN** the app SHALL show conversation B on the "file" tab, and the URL SHALL reflect `/apps/talk_browser/{tokenB}/file`

#### Scenario: Popstate with null state falls back to URL parsing
- **WHEN** a `popstate` event fires with `event.state` equal to `null` (e.g. the initial history entry)
- **THEN** the app SHALL fall back to extracting `token` and `tab` from the current URL path using `parsePath()`

### Requirement: Programmatic state changes do not push history entries
When the app updates `selectedToken` or `activeTab` in response to a `popstate` event (i.e. restoring state from the history stack), it SHALL NOT push a new history entry. Only user-initiated navigations SHALL push entries.

#### Scenario: Popstate restoration does not create a new history entry
- **WHEN** the user presses Back and the app restores the previous state
- **THEN** the history stack length SHALL remain unchanged (no new entry pushed)

#### Scenario: Restoring another conversation does not create a new history entry
- **WHEN** the user views conversation A on the "media" tab, selects conversation B, and then presses the browser Back button
- **THEN** the app SHALL NOT call `pushState`, and the Forward button SHALL still return to conversation B

#### Scenario: Automatic tab reset on conversation switch does not create an extra entry
- **WHEN** the user switches conversations and the app automatically resets `activeTab` to "overview"
- **THEN** only a single history entry SHALL be pushed for the conversation switch (not a second one for the tab reset)
