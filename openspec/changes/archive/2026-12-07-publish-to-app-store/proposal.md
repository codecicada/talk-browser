# Proposal

**TL;DR**
- Make the app acceptable to apps.nextcloud.com: valid `info.xml`, a `.tar.gz` archive.
- Publish each GitHub release to the store from CI, code-signed.
- Document the one-time store setup in `RELEASING.md`.

## Why

Talk Browser ships only as a zip on GitHub releases. The App Store rejects today's `info.xml` (element order breaks its schema) and accepts only signed `.tar.gz` archives.

## What Changes

- `info.xml`: schema order, `<website>`, a screenshot, refreshed description.
- `make release` also writes `talk_browser-X.Y.Z.tar.gz` from one staged folder.
- `build` CI job validates `info.xml` against the store schema and checks both archives.
- New release workflow: occ code signing, archives attached to the release, store upload; no upload without secrets.

## Capabilities

### New Capabilities
- `app-store-publishing`: store metadata and the release-to-store workflow.

### Modified Capabilities
- `release-archive`: tar.gz beside the zip.
- `ci-cd-pipeline`: build job checks store metadata and archives.

## Non-goals

- Creating the store account, certificate or secrets (user steps).
- Nightly releases.

## Impact

`talk_browser/appinfo/info.xml`, `talk_browser/Makefile`, `.github/workflows/`, `RELEASING.md`, `docs/`.
