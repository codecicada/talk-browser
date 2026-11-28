# l10n-french Specification

## Purpose

Defines the French translation shipped with Talk Browser: the source translation file, its quality bar and the compiled JSON the app loads.

## Requirements

### Requirement: French translation file
The app SHALL ship a French (`fr`) translation covering all current translatable strings.

#### Scenario: French locale loaded for French user
- **WHEN** a user with locale set to `fr` opens the Talk Browser app
- **THEN** all UI strings (tab labels, empty states, button labels, sort options, search placeholders) SHALL be displayed in French

#### Scenario: French .po file exists and is complete
- **WHEN** a developer inspects `talk_browser/translationfiles/fr/talk_browser.po`
- **THEN** every `msgid` from the `.pot` template SHALL have a non-empty `msgstr` French translation

### Requirement: French translation quality
French translations SHALL use natural, idiomatic French appropriate for a professional application UI.

#### Scenario: UI labels are natural French
- **WHEN** the French translation is reviewed
- **THEN** translations SHALL use standard French UI conventions (e.g., "Rechercher" for "Search", "Trier" for "Sort", "Fichiers" for "Files") rather than literal word-for-word translations

### Requirement: Compiled French JSON
The compiled French translation SHALL be present in the `l10n/` directory ready for Nextcloud to serve.

#### Scenario: Compiled files exist
- **WHEN** the app is deployed
- **THEN** `talk_browser/l10n/fr.json` and `talk_browser/l10n/fr.js` SHALL exist and contain all translated strings
