# Proposal

**TL;DR**
- The App Store listing shows one screenshot, of the Overview tab only.
- That screenshot predates 1.1.2: its Voice notes tab has no icon.
- List four current screenshots: Overview, Images & Video, Links, Locations.

## Why

One image undersells the app, and the one shown is out of date.

## What Changes

- New screenshots in `docs/screenshots/`, taken on the local dev stack with made-up content: `overview.png`, `media.png`, `links.png`, `locations.png`.
- `info.xml` lists them in that order; the store shows the first as the main image.
- The old `talk-browser.png` goes.
- The metadata test checks the order.

## Non-goals

- Changing app code or the store description.
- Releasing: the store reads `info.xml` only on upload, so the listing changes with the next release.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `app-store-publishing`: the listing carries one screenshot per main view, Overview first.

## Impact

`appinfo/info.xml`, `docs/screenshots/`, `tests/js/appStoreMetadata.test.js`.
