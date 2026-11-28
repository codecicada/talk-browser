# Proposal

**TL;DR**
- Repair 12 main specs so `openspec validate --specs --strict` passes.
- `release-archive` stops claiming the archive holds `css/`.
- `make release` stops zipping a stray `css/` folder.

## Why

Twelve main specs were saved without a `## Purpose`, and most also lack a
`## Requirements` header. OpenSpec reads them as having 0 requirements and
refuses to archive any change touching them. `release-archive` also lists
`css/` in the archive. Webpack injects styles from the JS bundle, `css/` is
gitignored, and the v1.0.13 archive has no `css/`.

## What Changes

- Give each malformed spec a title, a Purpose and a `## Requirements` header.
  Requirement and scenario text stays unchanged.
- `release-archive` lists six archive folders, without `css/`.
- Remove `$(APP_ID)/css` from the `release` zip in `talk_browser/Makefile`.

## Capabilities

### New Capabilities

### Modified Capabilities
- `release-archive`: the archive and build no longer include `css/`.

## Non-goals

- Rewording requirements, CI, release tooling beyond the `css/` line.

## Impact

`openspec/specs/*/spec.md` (12 files), `talk_browser/Makefile`,
`talk_browser/tests/js/releaseVersion.test.js`.
