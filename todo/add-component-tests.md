---
slug: add-component-tests
title: Add component tests for the main Talk Browser views
created: 2026-11-28
source: testing-strategy review on 2026-11-28; step 6 of its plan
---

## Why

No Vue component in `talk_browser/src/components/` is tested. Several of them
carry behaviour that the main specs describe and that only a manual check
covers today:

- `ErrorBoundary.vue`: `error-boundary` spec
- `LinkList.vue`: `go-to-talk-message` spec, plus lazy OG fetching with blob
  URLs that must be revoked
- `SettingsPanel.vue`: `settings-modal` spec, including the version and MIT
  licence shown in About
- `OverviewPanel.vue`: `overview-file-mime-icons` spec

## What

- Add dev dependencies `@vue/test-utils@1` (the Vue 2.7 line) and `happy-dom`,
  and set the environment per file so the existing `node` tests are unchanged.
- One test file per component under `talk_browser/tests/js/components/`.
  Cover main behaviour only, with no coverage gate:
  - `ErrorBoundary`: a throwing child renders the fallback, not a blank page,
    and the retry action re-renders.
  - `LinkList`:
    - OG metadata is fetched only for visible rows
    - the blob URL is revoked when a row unmounts
    - "Go to message" builds the right Talk URL
    - unsafe URLs are not rendered as links
  - `ConversationPicker`: the search filter, and Note to self listed first.
  - `MediaGallery` / `FileList`: preview URLs go through `safeFileId` and
    `safeWebdavUrl`.
  - `SettingsPanel`: shows `app-version` and `app-licence` from initial state,
    and falls back cleanly when either key is missing.
- Stub `@nextcloud/vue` components that need a running Nextcloud.

## Open questions

- `mount` with stubs, or `shallowMount`? `@nextcloud/vue` 8 pulls in a lot
  under a DOM environment.
- Several archived changes, such as `lazy-load-og-metadata` and
  `deduplicate-list-components`, never had their specs synced into
  `openspec/specs/`. Restore those specs here, or in a separate repair change?
- Wait for `fix-shared-items-load-races`? It sets up the DOM test environment
  first.
