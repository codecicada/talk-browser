# Spec Delta

## MODIFIED Requirements

### Requirement: release target builds and packages the app
Running `make release` from the `talk_browser/` directory SHALL produce a versioned zip archive and a versioned tar.gz archive of the app, both containing only runtime files, ready for distribution as a Nextcloud app.

#### Scenario: Successful release build
- **WHEN** the developer runs `make release` from `talk_browser/`
- **THEN** `npm run build` executes first (rebuilding `js/`, which also carries the app's styles)
- **AND** a zip archive named `talk_browser-<version>.zip` is written to the project root (parent of `talk_browser/`)
- **AND** a tar.gz archive named `talk_browser-<version>.tar.gz` is written next to it
- **AND** the version in both filenames matches the `version` field in `package.json`

#### Scenario: Packing a staged folder without rebuilding
- **GIVEN** `make stage` has copied the runtime files to `build/talk_browser/` at the project root, and a step has since changed that folder (for example by code signing)
- **WHEN** the developer runs `make archives`
- **THEN** both archives are written from `build/talk_browser/` as it stands, without running `npm run build`

### Requirement: archive contains exactly the runtime files
Both archives SHALL contain a single top-level `talk_browser/` folder with exactly these subdirectories and no others: `appinfo/`, `lib/`, `templates/`, `js/`, `img/`, `l10n/`. The tar.gz and the zip SHALL list the same files.

#### Scenario: Archive contents are correct
- **WHEN** the release archive is inspected (e.g., `unzip -l` or `tar -tzf`)
- **THEN** it contains `talk_browser/appinfo/`, `talk_browser/lib/`, `talk_browser/templates/`, `talk_browser/js/`, `talk_browser/img/`, `talk_browser/l10n/`
- **AND** it does NOT contain `talk_browser/src/`, `talk_browser/node_modules/`, `talk_browser/translationfiles/`, `talk_browser/package.json`, `talk_browser/Makefile`, or any other dev/source file

#### Scenario: A stray css folder is left out
- **GIVEN** a `talk_browser/css/` folder exists in the working tree (it is gitignored)
- **WHEN** the developer runs `make release`
- **THEN** neither archive contains `talk_browser/css/`

#### Scenario: Both archives match
- **WHEN** `make release` has run
- **THEN** the file list of `talk_browser-<version>.tar.gz` equals that of `talk_browser-<version>.zip`

#### Scenario: Stale staged files are dropped
- **GIVEN** `build/talk_browser/` holds a file from an earlier run, such as `appinfo/signature.json`
- **WHEN** the developer runs `make stage`
- **THEN** that file is gone from `build/talk_browser/`
