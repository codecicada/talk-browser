# Spec Delta

## ADDED Requirements

### Requirement: Build checks store metadata and archives
After the production build, the `build` job SHALL validate `talk_browser/appinfo/info.xml` against the App Store schema, build both release archives, and fail unless each holds one top-level `talk_browser/` folder with `appinfo/info.xml`, the two list the same files, and the tarball is at most 20 MB. The required check names SHALL stay the same.

#### Scenario: Valid metadata and archives
- **WHEN** a pull request leaves `info.xml` schema-valid and the archives well-formed
- **THEN** the `build` check passes

#### Scenario: Invalid metadata
- **WHEN** a pull request puts an `info.xml` element out of schema order
- **THEN** the `build` check fails

#### Scenario: Required checks unchanged
- **WHEN** a pull request is opened against `main`
- **THEN** the required checks stay `lint`, `build`, `test-js`, `test-php (8.1)` and `test-php (8.4)`
