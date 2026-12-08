# app-store-publishing Specification

## Purpose

Lets the Nextcloud App Store accept Talk Browser: store-valid app metadata, and a release workflow that signs each GitHub release and uploads it to apps.nextcloud.com.

## Requirements

### Requirement: info.xml validates against the store schema
`talk_browser/appinfo/info.xml` SHALL validate against the App Store schema at `https://apps.nextcloud.com/schema/apps/info.xsd`, elements in schema order.

#### Scenario: Schema validation passes
- **WHEN** `xmllint --noout --schema info.xsd talk_browser/appinfo/info.xml` runs
- **THEN** it exits 0

#### Scenario: Misordered element fails
- **GIVEN** `<namespace>` placed before `<summary>`
- **WHEN** the same validation runs
- **THEN** it exits non-zero

### Requirement: Store listing metadata
`info.xml` SHALL declare a `<website>` and `<bugs>` pointing at the public repository, and HTTPS `<screenshot>` entries of at most 2 MiB each that the repository holds: the Overview, Images & Video, Links and Locations views, in that order. The description SHALL name the app "Talk Browser".

#### Scenario: Screenshot resolves
- **GIVEN** each `<screenshot>` URL in `info.xml` points at `docs/screenshots/` on `main`
- **THEN** that file exists in the repository and is at most 2 MiB

#### Scenario: Screenshots in listing order
- **WHEN** the `<screenshot>` entries are read in order
- **THEN** they are `overview.png`, `media.png`, `links.png` and `locations.png`

#### Scenario: Description uses the app name
- **WHEN** the `<description>` is read
- **THEN** it says "Talk Browser" and not "Talk Content Browser"

### Requirement: Release publishes to the App Store
Publishing a GitHub release `vX.Y.Z` SHALL run a workflow that builds the app, code-signs it with `occ integrity:sign-app`, attaches `talk_browser-X.Y.Z.tar.gz` and `talk_browser-X.Y.Z.zip` to that release, and uploads the tarball to the App Store with a signature from the app's private key.

#### Scenario: Release with secrets
- **GIVEN** the `APP_PRIVATE_KEY` and `APPSTORE_TOKEN` repository secrets are set
- **WHEN** release `v1.2.0` is published and `info.xml` declares `1.2.0`
- **THEN** both archives are attached to the release, both contain `talk_browser/appinfo/signature.json`, and the store receives the tarball's download URL

#### Scenario: Tag and version disagree
- **WHEN** release `v1.2.0` is published and `info.xml` declares `1.1.0`
- **THEN** the workflow fails before building and names both versions

### Requirement: No store upload without secrets
When `APP_PRIVATE_KEY` or `APPSTORE_TOKEN` is not set, the release workflow SHALL attach unsigned archives to the release, skip code signing and the store upload, and say so in its log.

#### Scenario: Secrets missing
- **GIVEN** `APPSTORE_TOKEN` is not set
- **WHEN** a release is published
- **THEN** the workflow succeeds, the archives are attached, and no request is sent to apps.nextcloud.com

### Requirement: No secret in the repository
The private key, the store token and any certificate secret SHALL live only in GitHub Actions secrets or on the maintainer's machine, never in a tracked file or a workflow log.

#### Scenario: Key handled in CI
- **WHEN** the workflow signs the app
- **THEN** the key is written only to a runner-local file outside the archives and is not echoed
