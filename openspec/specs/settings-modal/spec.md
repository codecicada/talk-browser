# settings-modal Specification

## Purpose

Defines the Talk Browser settings modal opened from the sidebar: the group and empty conversation visibility toggles, the conversation sort order, their saved preferences and the About section.

## Requirements

### Requirement: Settings entry point in sidebar
The app SHALL display a gear-icon button at the bottom of the sidebar navigation (in the `#footer` slot of `NcAppNavigation`). Clicking the button SHALL open a modal dialog (`NcDialog`) containing the settings panel.

#### Scenario: Settings button is visible in sidebar
- **WHEN** the app loads
- **THEN** the sidebar SHALL display a gear-icon button at its bottom

#### Scenario: Settings modal opens on click
- **WHEN** the user clicks the gear-icon button
- **THEN** a modal dialog SHALL open displaying the View and About sections

#### Scenario: Settings modal closes
- **WHEN** the user clicks the X button or clicks outside the modal
- **THEN** the modal SHALL close and the user SHALL return to the main conversation view

### Requirement: Toggle group conversation visibility
The settings panel SHALL include a toggle (checkbox) labelled "Show group conversations" that controls whether group conversations (types 2: GROUP and 3: PUBLIC) appear in the conversation list.

#### Scenario: Toggle is enabled by default
- **WHEN** the user opens settings for the first time (no stored preference)
- **THEN** the "Show group conversations" toggle SHALL be checked (enabled) and all conversation types SHALL be visible

#### Scenario: User hides group conversations
- **WHEN** the user unchecks the "Show group conversations" toggle
- **THEN** the conversation list SHALL immediately hide all conversations of type GROUP (2) and PUBLIC (3)
- **AND** only ONE_TO_ONE (1), NOTE_TO_SELF (6), and other non-group types SHALL remain visible

#### Scenario: User re-enables group conversations
- **WHEN** the user checks the "Show group conversations" toggle after having it disabled
- **THEN** the conversation list SHALL immediately show all conversations including GROUP and PUBLIC types

### Requirement: Persist group visibility preference
The toggle state SHALL be persisted in the browser's `localStorage` under the key `talk_browser.hideGroupConversations` so it survives page reloads.

#### Scenario: Preference survives page reload
- **WHEN** the user disables group conversations and reloads the page
- **THEN** the toggle SHALL reflect the stored preference (unchecked) and group conversations SHALL remain hidden

#### Scenario: localStorage unavailable
- **WHEN** `localStorage` is not available (private browsing, storage full)
- **THEN** the app SHALL default to showing all conversations (toggle checked) without throwing an error

### Requirement: About section displays app metadata
The settings panel SHALL include an "About" section that displays the app name, version number, licence, and a link to the repository. The licence SHALL be the one in the repository's `LICENSE` file, and `appinfo/info.xml` SHALL declare the same licence.

#### Scenario: About section shows correct metadata
- **WHEN** the user opens the settings modal
- **THEN** the About section SHALL display:
  - The app name ("Talk Browser")
  - The current version number (read from server-provided initial state)
  - The licence ("MIT")
  - A clickable link to the repository

#### Scenario: Version reflects appinfo/info.xml
- **WHEN** the app version is bumped in `appinfo/info.xml`
- **THEN** the About section SHALL display the updated version without any frontend code changes

#### Scenario: Licence matches LICENSE
- **GIVEN** the repository `LICENSE` file is the MIT License
- **WHEN** the licence check runs
- **THEN** `appinfo/info.xml` `<licence>` SHALL be `MIT`
- **AND** the `app-licence` initial state provided by `PageController` SHALL be `MIT`

### Requirement: All new strings are translatable
Every user-facing string introduced by this change SHALL be wrapped with `t('talk_browser', ...)` and registered in `l10n-strings.js` for extraction by `translationtool.phar`.

#### Scenario: Settings strings appear in l10n extraction
- **WHEN** the l10n extraction tool runs
- **THEN** all new strings (section headers, toggle label, about text) SHALL be discoverable and included in the translation catalogue

### Requirement: Choose conversation sort order
The settings panel's View section SHALL offer a single choice labelled "Sort conversations" with four options: Recent activity, Name A→Z, Name Z→A and Unread first. The conversation list SHALL follow the chosen order immediately.

#### Scenario: Recent activity is the default
- **GIVEN** no stored sort preference
- **WHEN** the user opens settings
- **THEN** "Recent activity" SHALL be selected
- **AND** the conversation list SHALL be in Recent activity order

#### Scenario: User changes the sort order
- **WHEN** the user selects "Name A→Z"
- **THEN** the conversation list SHALL be reordered by name without reloading

### Requirement: Conversation sort orders
Each order SHALL apply to the conversations the list shows, after the group visibility setting and before the search filter.

#### Scenario: Recent activity
- **WHEN** the order is Recent activity
- **THEN** conversations SHALL be listed by last activity, newest first
- **AND** conversations with no recorded activity SHALL come last

#### Scenario: Name A→Z
- **WHEN** the order is Name A→Z
- **THEN** conversations SHALL be listed by display name, A to Z, ignoring case and accents

#### Scenario: Name Z→A
- **WHEN** the order is Name Z→A
- **THEN** conversations SHALL be listed by display name, Z to A, ignoring case and accents

#### Scenario: Unread first
- **WHEN** the order is Unread first
- **THEN** conversations with unread messages SHALL come before those without
- **AND** each of the two groups SHALL be in Recent activity order

#### Scenario: Ties keep a stable order
- **GIVEN** two conversations with equal sort keys
- **WHEN** the list is sorted
- **THEN** they SHALL keep their relative order from the Talk API

### Requirement: Note to self stays first
Note to self SHALL be the first conversation in the list whatever the sort order.

#### Scenario: Note to self under a name sort
- **GIVEN** a conversation named "Alice" and Note to self
- **WHEN** the order is Name A→Z
- **THEN** Note to self SHALL be first and "Alice" second

#### Scenario: Note to self with older activity
- **GIVEN** Note to self has older activity than every other conversation
- **WHEN** the order is Recent activity
- **THEN** Note to self SHALL still be first

### Requirement: Persist sort preference
The chosen order SHALL be stored in the browser's `localStorage` under the key `talk_browser.conversationSort` so it survives page reloads.

#### Scenario: Preference survives page reload
- **WHEN** the user selects "Unread first" and reloads the page
- **THEN** "Unread first" SHALL be selected and the list SHALL be in that order

#### Scenario: Stored value is unknown
- **GIVEN** `talk_browser.conversationSort` holds a value that is not one of the four orders
- **WHEN** the app loads
- **THEN** the app SHALL use Recent activity

#### Scenario: localStorage unavailable
- **WHEN** `localStorage` is not available (private browsing, storage full)
- **THEN** the app SHALL use Recent activity and changing the order SHALL work for the session without throwing an error

### Requirement: Toggle visibility of conversations with nothing shared
The settings panel's View section SHALL include a toggle labelled "Show conversations with nothing shared". When it is unchecked, the conversation list SHALL hide every conversation whose share overview has no items in any tab type (images and video, files, audio, voice notes, locations, other). Note to self and the open conversation SHALL stay listed. The toggle SHALL combine with "Show group conversations" and the chosen sort order.

#### Scenario: Toggle is checked by default
- **WHEN** the user opens settings with no stored preference
- **THEN** "Show conversations with nothing shared" SHALL be checked
- **AND** every conversation SHALL be listed

#### Scenario: User hides empty conversations
- **GIVEN** conversation A has shared files and conversation B has nothing shared
- **WHEN** the user unchecks the toggle
- **THEN** A SHALL be listed and B SHALL NOT be listed once their overviews have loaded

#### Scenario: Conversation not yet checked stays listed
- **WHEN** the toggle is unchecked and a conversation's overview has not loaded or failed to load
- **THEN** that conversation SHALL stay listed

#### Scenario: Note to self and open conversation stay listed
- **GIVEN** the toggle is unchecked
- **WHEN** Note to self or the open conversation has nothing shared
- **THEN** it SHALL stay listed

#### Scenario: User shows empty conversations again
- **WHEN** the user checks the toggle after unchecking it
- **THEN** every conversation SHALL be listed again, subject to the group toggle

### Requirement: Persist empty conversation visibility preference
The toggle state SHALL be persisted in `localStorage` under the key `talk_browser.hideEmptyConversations`.

#### Scenario: Preference survives page reload
- **WHEN** the user unchecks the toggle and reloads the page
- **THEN** the toggle SHALL be unchecked and conversations with nothing shared SHALL be hidden

#### Scenario: localStorage unavailable
- **WHEN** `localStorage` is not available
- **THEN** the toggle SHALL be checked and every conversation SHALL be listed, without an error
