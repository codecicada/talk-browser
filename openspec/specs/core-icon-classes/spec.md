# core-icon-classes Specification

## Purpose

Keeps every icon class the app sets to one Nextcloud core defines, so no tab or list item renders a blank icon.

## Requirements

### Requirement: Icon classes come from Nextcloud core

Every `icon-*` class the app sets SHALL be one that Nextcloud core defines on every supported server version, optionally with a `-dark` or `-white` suffix. The app ships no icon CSS of its own.

#### Scenario: Voice notes tab
- **WHEN** the tab bar renders the Voice notes tab
- **THEN** its icon class is `icon-audio`

#### Scenario: Voice note list item
- **WHEN** the audio list renders a voice note
- **THEN** its icon class is `icon-audio`, and a non-voice audio file's is `icon-sound`

#### Scenario: Deck card item
- **WHEN** a shared Deck card item renders in the generic list
- **THEN** its icon class is `icon-category-organization`

#### Scenario: Unknown icon class in the source
- **GIVEN** the core icon names of Nextcloud 29 and 32 recorded in `tests/js/fixtures/core-icons.json`
- **WHEN** any `icon-*` class in `src/` is not in that list
- **THEN** `tests/js/coreIcons.test.js` fails and names the class and file
