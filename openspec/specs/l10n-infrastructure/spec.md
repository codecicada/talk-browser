# l10n-infrastructure Specification

## Purpose

Defines the localisation tooling for Talk Browser: the l10n folder layout, string extraction, compilation, make and npm targets, and the registry of dynamic strings.

## Requirements

### Requirement: l10n directory structure
The app SHALL have a `l10n/` directory at `talk_browser/l10n/` containing compiled translation files in the format expected by Nextcloud core.

#### Scenario: l10n directory exists with required files
- **WHEN** the app is built and translations are compiled
- **THEN** the `talk_browser/l10n/` directory SHALL contain a `.pot` template file, and for each supported language, a `.po` source file, a `.json` compiled file, and a `.js` loader file

### Requirement: String extraction via translationtool
The build system SHALL provide a command to extract all translatable strings from the app's source code into a `.pot` template file.

#### Scenario: Extracting strings from source
- **WHEN** the developer runs the extraction command (via `make l10n-extract` or `npm run l10n:extract`)
- **THEN** all strings passed as literals to `t('talk_browser', ...)` across all `.vue` and `.js` source files SHALL be collected into `talk_browser/translationfiles/templates/talk_browser.pot`

#### Scenario: Dynamic strings are discoverable
- **WHEN** the extraction tool processes the codebase
- **THEN** strings defined in `constants.js` (tab labels, sort option labels) SHALL be discoverable via a `src/l10n-strings.js` registry file containing explicit `t()` calls with string literals

### Requirement: Translation compilation
The build system SHALL provide a command to compile `.po` translation files into the JSON format consumed by Nextcloud's `@nextcloud/l10n` runtime.

#### Scenario: Compiling translations
- **WHEN** the developer runs the compilation command (via `make l10n-compile`)
- **THEN** each `.po` file in `talk_browser/translationfiles/<lang>/talk_browser.po` SHALL be compiled to `talk_browser/l10n/<lang>.json` and `talk_browser/l10n/<lang>.js`

### Requirement: Makefile with l10n targets
The app SHALL include a `Makefile` in the `talk_browser/` directory with targets for translation extraction and compilation.

#### Scenario: Make targets available
- **WHEN** the developer runs `make` with no arguments in `talk_browser/`
- **THEN** the available targets SHALL include `l10n-extract` and `l10n-compile`

### Requirement: npm convenience script
The `package.json` SHALL include an npm script for l10n extraction convenience.

#### Scenario: npm run l10n
- **WHEN** the developer runs `npm run l10n:extract` in `talk_browser/`
- **THEN** it SHALL execute the same extraction as `make l10n-extract`

### Requirement: Direct dependency on @nextcloud/l10n
The app SHALL list `@nextcloud/l10n` as a direct dependency in `package.json`.

#### Scenario: Package dependency
- **WHEN** a developer inspects `talk_browser/package.json`
- **THEN** `@nextcloud/l10n` SHALL appear in the `dependencies` section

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
