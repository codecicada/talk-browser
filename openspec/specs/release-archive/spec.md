# release-archive Specification

## Purpose

Defines how `make release` builds the distributable Talk Browser archive: a
versioned zip holding only the files a Nextcloud server needs to run the app.

## Requirements

### Requirement: release target builds and packages the app
Running `make release` from the `talk_browser/` directory SHALL produce a versioned zip archive of the app containing only runtime files, ready for distribution as a Nextcloud app.

#### Scenario: Successful release build
- **WHEN** the developer runs `make release` from `talk_browser/`
- **THEN** `npm run build` executes first (rebuilding `js/`, which also carries the app's styles)
- **AND** a zip archive named `talk_browser-<version>.zip` is written to the project root (parent of `talk_browser/`)
- **AND** the version in the filename matches the `version` field in `package.json`

### Requirement: archive contains exactly the runtime files
The zip archive SHALL contain a top-level `talk_browser/` folder with exactly these subdirectories and no others: `appinfo/`, `lib/`, `templates/`, `js/`, `img/`, `l10n/`.

#### Scenario: Archive contents are correct
- **WHEN** the release archive is inspected (e.g., `unzip -l`)
- **THEN** it contains `talk_browser/appinfo/`, `talk_browser/lib/`, `talk_browser/templates/`, `talk_browser/js/`, `talk_browser/img/`, `talk_browser/l10n/`
- **AND** it does NOT contain `talk_browser/src/`, `talk_browser/node_modules/`, `talk_browser/translationfiles/`, `talk_browser/package.json`, `talk_browser/Makefile`, or any other dev/source file

#### Scenario: A stray css folder is left out
- **GIVEN** a `talk_browser/css/` folder exists in the working tree (it is gitignored)
- **WHEN** the developer runs `make release`
- **THEN** the archive does NOT contain `talk_browser/css/`

### Requirement: release target is documented in make help
The `help` target output SHALL include an entry for `release` describing its purpose.

#### Scenario: Help lists the release target
- **WHEN** the developer runs `make help` from `talk_browser/`
- **THEN** the output includes a line for `release` explaining it builds and packages the app for distribution

### Requirement: release refuses mismatched versions
Before building, `make release` SHALL compare the `<version>` in `appinfo/info.xml` with the `version` in `package.json` and fail, naming both values, when they differ. The same check SHALL be runnable on its own as `make check-version`.

#### Scenario: Versions match
- **WHEN** `info.xml` and `package.json` both declare `1.0.13`
- **AND** the developer runs `make check-version` from `talk_browser/`
- **THEN** the command exits 0

#### Scenario: Versions differ
- **WHEN** `info.xml` declares `1.0.13` and `package.json` declares `1.0.12`
- **AND** the developer runs `make check-version` or `make release` from `talk_browser/`
- **THEN** the command exits non-zero before any build or archive step runs
- **AND** its output names both `1.0.13` and `1.0.12`
