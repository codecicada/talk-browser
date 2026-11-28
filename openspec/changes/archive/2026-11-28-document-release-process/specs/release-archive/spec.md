## ADDED Requirements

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
