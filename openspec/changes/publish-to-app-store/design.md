# Design

## Context

`make release` zips six runtime folders straight from `talk_browser/` (seam: the `release` target in `talk_browser/Makefile`). Releases are cut by hand: tag, then `gh release create` with the zip (seam: `RELEASING.md` step 3). The App Store wants a `.tar.gz`, an `info.xml` valid against its XSD, an archive signature from the app key, and, once used, occ code signing on every later release.

## Decisions

### D1. Stage once, pack twice
- **Decision:** `make stage` copies the runtime folders to `build/talk_browser/` (wiped first). `make archives` packs that folder into the zip and the tar.gz. `make release` = `check-version` + `build` + `stage` + `archives`.
- **Consequences:** CI can sign the staged folder between `stage` and `archives`, so both archives carry the same `signature.json` (scenario "Packing a staged folder without rebuilding", "Stale staged files are dropped"). `build/` and `*.tar.gz` are git-ignored.
- **Alternatives:** tar straight from `talk_browser/` like the zip: signing would then write `signature.json` into the working tree.

### D2. Archive checks as a script
- **Decision:** `talk_browser/scripts/check-archives.sh <version>` checks one top-level folder, `appinfo/info.xml`, equal file lists, tarball ≤ 20 MB. The `build` job runs it after `make stage archives` (scenario "Valid metadata and archives"). Tested by `tests/js/releaseVersion.test.js`, which already drives the Makefile in a temp copy.
- **Alternatives:** a new CI job: adds a check name, which the spec keeps fixed ("Required checks unchanged").

### D3. Schema check fetches the live XSD
- **Decision:** the `build` job downloads `https://apps.nextcloud.com/schema/apps/info.xsd` (`curl --retry 3`) and runs `xmllint --schema` (scenario "Schema validation passes").
- **Consequences:** a store outage fails `build`; rerun fixes it.
- **Alternatives:** vendor the XSD: drifts from what the store enforces.

### D4. Publish on `release: published`
- **Decision:** `.github/workflows/appstore-publish.yml` runs when a GitHub release is published. It checks tag `v` + `info.xml` version, builds, stages, signs, packs, uploads both archives with `gh release upload --clobber`, then calls `nextcloud-libraries/nextcloud-appstore-push-action` pinned to the v1.0.3 SHA with the tarball's release-asset URL (scenarios "Release with secrets", "Tag and version disagree").
- **Consequences:** release notes stay human-written; the maintainer no longer attaches the zip by hand.
- **Alternatives:** trigger on tag push and create the release in CI: loses hand-written notes.

### D5. occ code signing from a server release
- **Decision:** the workflow downloads `https://download.nextcloud.com/server/releases/latest.tar.bz2` and runs `php nextcloud/occ integrity:sign-app` with the key from `APP_PRIVATE_KEY` and the public `talk_browser/talk_browser.crt` from `nextcloud/app-certificate-requests`. Same approach as Nextcloud's `appstore-build-publish.yml` template. The key goes to `$RUNNER_TEMP`, outside the archives (scenario "Key handled in CI").
- **Consequences:** once a store release is signed, every later one must be.
- **Alternatives:** archive signature only: user chose occ signing.

### D6. Secrets gate
- **Decision:** a step output `publish=true` only when both `APP_PRIVATE_KEY` and `APPSTORE_TOKEN` are non-empty; signing and the store push are skipped otherwise, with a log line (scenario "Secrets missing").
- **Consequences:** releases cut before the store setup still get their archives.

### D7. Store listing
- **Decision:** reorder `info.xml` to XSD order, add `<website>` (repository URL), refresh the description, add `<screenshot>` pointing at `https://raw.githubusercontent.com/codecicada/talk-browser/main/docs/screenshots/talk-browser.png`, taken from the dev stack with seeded fake conversations. Licence stays `MIT` (accepted by the XSD).

## Risks / Trade-offs

- [Store rejects `MIT` with `min-version` 29; the XSD only comments that SPDX ids need 31] → the first store upload shows it; fall back to `mit` in a follow-up.
- [`latest.tar.bz2` changes the occ used for signing] → `integrity:sign-app` output format is stable across majors.
- [Workflow untestable before a release] → local run of the signing step on the dev stack with a throwaway key and self-signed cert; `actionlint` on the workflow.
