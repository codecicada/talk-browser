# content-tab-visibility Specification

## Purpose

Defines which content tabs the tab bar shows for a conversation: the tabs its share overview proves empty are hidden, while Overview, Links and the active tab always show.

## Requirements

### Requirement: Hide tabs the overview proves empty
The tab bar SHALL hide the Images & Video, Files, Audio, Voice notes, Locations and Other tabs when the conversation's loaded share overview has no items of that type. Overview and Links SHALL always be shown.

#### Scenario: Empty type is hidden
- **GIVEN** a conversation whose overview has files but no audio
- **WHEN** the overview finishes loading
- **THEN** the Files tab SHALL be shown
- **AND** the Audio tab SHALL NOT be shown

#### Scenario: Links stays without shared links in the overview
- **GIVEN** a conversation whose overview is empty
- **WHEN** the overview finishes loading
- **THEN** only the Overview and Links tabs SHALL be shown

#### Scenario: Tabs follow the selected conversation
- **GIVEN** conversation A has audio and conversation B has none
- **WHEN** the user switches from A to B
- **THEN** the Audio tab SHALL NOT be shown once B's overview has loaded

### Requirement: Show every tab when emptiness is unknown
The tab bar SHALL show every tab while the overview is loading and when it failed to load.

#### Scenario: Overview still loading
- **WHEN** a conversation is opened and its overview has not loaded
- **THEN** every tab SHALL be shown

#### Scenario: Overview failed
- **WHEN** the overview request fails
- **THEN** every tab SHALL be shown

### Requirement: Active tab stays visible
The active tab SHALL be shown even when the overview proves its type empty.

#### Scenario: Deep link to an empty tab
- **GIVEN** a URL that opens the Audio tab of a conversation with no audio
- **WHEN** the overview finishes loading
- **THEN** the Audio tab SHALL be shown and selected
- **AND** its empty state SHALL be shown

#### Scenario: Leaving the empty active tab hides it
- **GIVEN** the Audio tab is active and the overview has no audio
- **WHEN** the user selects another tab
- **THEN** the Audio tab SHALL NOT be shown
