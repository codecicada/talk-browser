# Proposal

**TL;DR**
- Generic `RELEASING.md`: version bump, build, tag, GitHub release, install.
- `make release` refuses mismatched `info.xml` and `package.json` versions.
- Repair the malformed `release-archive` spec so this change can archive.

## Why

Releases are undocumented, and the README describes an unused App Store route.
The v1.0.11 archive shipped with a version not matching its release; nothing
checks that the two version fields agree.

## What Changes

- Add `RELEASING.md`; tags are `vX.Y.Z` from now on.
- Point the README's "App Store publishing" section to it.
- Add a tested `check-version` make target that `release` runs first.
- Repair `release-archive` spec headers; requirement text unchanged.

## Capabilities

### New Capabilities

### Modified Capabilities
- `release-archive`: release refuses mismatched versions.

## Non-goals

- Other malformed specs, CI, App Store, deleting old tags, server specifics.

## Impact

`RELEASING.md`, `README.md`, `talk_browser/Makefile`, `talk_browser/tests/js/`,
`openspec/specs/release-archive/spec.md`.
