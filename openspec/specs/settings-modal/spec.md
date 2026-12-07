# settings-modal Specification

## Purpose

Defines the Talk Browser settings modal opened from the sidebar: the group conversation visibility toggle, the conversation sort order, their saved preferences and the About section.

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
