# Spec Delta

## ADDED Requirements

### Requirement: Choose conversation sort order
The settings panel's View section SHALL offer a single choice labelled "Sort conversations" with four options: Recent activity, Name A–Z, Name Z–A and Unread first. The conversation list SHALL follow the chosen order immediately.

#### Scenario: Recent activity is the default
- **GIVEN** no stored sort preference
- **WHEN** the user opens settings
- **THEN** "Recent activity" SHALL be selected
- **AND** the conversation list SHALL be in Recent activity order

#### Scenario: User changes the sort order
- **WHEN** the user selects "Name A–Z"
- **THEN** the conversation list SHALL be reordered by name without reloading

### Requirement: Conversation sort orders
Each order SHALL apply to the conversations the list shows, after the group visibility setting and before the search filter.

#### Scenario: Recent activity
- **WHEN** the order is Recent activity
- **THEN** conversations SHALL be listed by last activity, newest first
- **AND** conversations with no recorded activity SHALL come last

#### Scenario: Name A–Z
- **WHEN** the order is Name A–Z
- **THEN** conversations SHALL be listed by display name, A to Z, ignoring case and accents

#### Scenario: Name Z–A
- **WHEN** the order is Name Z–A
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
- **WHEN** the order is Name A–Z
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
