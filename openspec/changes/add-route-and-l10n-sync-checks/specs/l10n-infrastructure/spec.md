## MODIFIED Requirements

### Requirement: String registry file for dynamic translations
A `src/l10n-strings.js` file SHALL exist containing explicit `t()` calls for every translatable string that is defined as a plain string in `constants.js` and wrapped with `t()` only at render time. An automated test (`tests/js/l10nSync.test.js`) SHALL verify the registry covers every such label.

#### Scenario: Registry covers all dynamic strings
- **WHEN** a new label is added to `constants.js` (tab label or sort option label)
- **THEN** a corresponding `t('talk_browser', '<label>')` call MUST be added to `src/l10n-strings.js` to ensure extraction discovers it

#### Scenario: Unregistered label fails the tests
- **GIVEN** a `TABS[].label` or `SORT_OPTIONS[*][].label` with no matching `t()` literal in `src/l10n-strings.js`
- **WHEN** `npm test` runs
- **THEN** the test SHALL fail and name the label

#### Scenario: Registry is not imported at runtime
- **WHEN** the app is bundled with webpack
- **THEN** `src/l10n-strings.js` SHALL NOT be imported by any other module — it exists solely for the extraction tool
