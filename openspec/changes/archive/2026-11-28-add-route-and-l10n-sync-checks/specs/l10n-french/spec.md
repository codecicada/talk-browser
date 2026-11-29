## ADDED Requirements

### Requirement: French coverage is checked automatically
An automated test (`tests/js/l10nSync.test.js`) SHALL verify that every `t('talk_browser', …)` and `n('talk_browser', …)` literal in `src/` has a non-empty French translation in `l10n/fr.json`, and that `l10n/fr.js` registers the same translations as `l10n/fr.json`.

#### Scenario: Untranslated string fails the tests
- **GIVEN** a `t('talk_browser', '<text>')` literal in `src/` with no entry in `l10n/fr.json`
- **WHEN** `npm test` runs
- **THEN** the test SHALL fail and name the file and the string

#### Scenario: Untranslated plural fails the tests
- **GIVEN** an `n('talk_browser', '<one>', '<many>', count)` literal in `src/` with no two-form entry under `_<one>_::_<many>_` in `l10n/fr.json`
- **WHEN** `npm test` runs
- **THEN** the test SHALL fail and name the file and the key

#### Scenario: Compiled files drift apart
- **GIVEN** `l10n/fr.js` and `l10n/fr.json` hold different translations
- **WHEN** `npm test` runs
- **THEN** the test SHALL fail
