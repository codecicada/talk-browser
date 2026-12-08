## ADDED Requirements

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
