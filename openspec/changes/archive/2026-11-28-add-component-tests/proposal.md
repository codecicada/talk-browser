# Proposal

**TL;DR**
- No Vue component in `talk_browser/src/components/` has a test.
- Add Vitest component tests for the views whose behaviour the main specs describe.
- Tests only: no component changes, no coverage gate.

## Why

The `error-boundary`, `go-to-talk-message`, `settings-modal` and `overview-file-mime-icons` behaviour, the lazy OG fetching and the URL guards in the lists are checked by hand only.

## What Changes

- Vitest compiles `.vue` files. Component tests run in `happy-dom`, set per file; existing tests stay on `node`.
- One test file each for `ErrorBoundary`, `LinkList`, `ConversationPicker`, `MediaGallery`, `FileList`, `OverviewPanel` and `SettingsPanel`, with `@nextcloud/vue` stubbed.

## Capabilities

### New Capabilities

### Modified Capabilities
- `ci-cd-pipeline`: the JavaScript suite includes component tests.

## Non-goals

- Restoring specs of older archived changes that were never synced.
- Coverage thresholds; `App.vue` and composable tests.

## Impact

`talk_browser/vitest.config.js`, `talk_browser/package.json` and lockfile (dev only), `talk_browser/tests/js/components/`.
