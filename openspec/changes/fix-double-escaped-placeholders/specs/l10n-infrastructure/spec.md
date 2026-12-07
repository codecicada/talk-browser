## ADDED Requirements

### Requirement: Placeholder values render literally
A translated string with placeholders, shown as text or as an attribute, SHALL show each placeholder value as written, with no HTML entities, in every language.

#### Scenario: Tab label with an ampersand in the search field
- **GIVEN** the Images & Video tab is active
- **WHEN** the search field renders
- **THEN** its label reads `Search Images & Video`, not `Search Images &amp; Video`

#### Scenario: French
- **GIVEN** the French translations are loaded
- **WHEN** the Images & Video tab's search field renders
- **THEN** its label reads `Rechercher Images & Vidéo`

#### Scenario: Value with markup characters
- **WHEN** a placeholder value is `a<b & "c"`
- **THEN** the rendered text holds `a<b & "c"` and no element is created from it
