# Tasks

Commands run from `talk_browser/`.

## 1. Emptiness rule

- [x] 1.1 Add `overviewHasItems(overview, objectType)` and `overviewHasAnyItems(overview)` in `src/utils/overview.js`, with `tests/js/overview.test.js` covering missing key, empty array, non-empty array, `null` overview and a non-tab type (e.g. `poll`) being ignored by `overviewHasAnyItems`.
  - tdd: yes — pure function, test first.
  - red: `npx vitest run tests/js/overview.test.js` → Error: Cannot find module '../../src/utils/overview.js'
  - Accept: `npx vitest run tests/js/overview.test.js` passes.
- [x] 1.2 Refactor `OverviewPanel.vue` `sections` to use `overviewHasItems` instead of its inline `?? []` length check (refactors the owner, no duplicate rule).
  - tdd: no — behaviour unchanged; existing tests guard it.
  - Accept: `npx vitest run tests/js/components/OverviewPanel.test.js` passes unchanged.

## 2. Tab visibility

- [x] 2.1 Add `hiddenTabs` prop to `src/components/ContentTabs.vue`; make `tabs` a computed that drops hidden ids but keeps `activeTab`. Tests in `tests/js/components/ContentTabs.test.js`: hidden id not rendered; active hidden id still rendered; default renders all eight.
  - tdd: yes — new prop behaviour.
  - red: `npx vitest run tests/js/components/ContentTabs.test.js` → AssertionError: expected [ 'overview', 'media', 'file', …(5) ] to deeply equal [ 'overview', 'media', 'file', …(3) ]
  - Accept: ContentTabs test file passes.
- [x] 2.2 In `src/App.vue`, compute `hiddenTabs` from `overviewData`, `overviewLoading`, `overviewError` and `selectedToken` (never `overview` or `links`; empty while loading, on error, or with no conversation) and pass it to `ContentTabs`. Tests in `tests/js/components/App.test.js`: overview with files only hides Audio but not Files or Links; failed overview shows all tabs; deep link to empty Audio keeps Audio visible.
  - tdd: yes — spec scenarios map one to one.
  - red: `npx vitest run tests/js/components/App.test.js -t 'hidden tabs'` → AssertionError: expected undefined to deeply equal []
  - Accept: App test file passes.

- [x] 2.3 Update `tests/e2e/specs/tabs.spec.js` to switch only through the seeded conversation's tabs (Overview, Images & Video, Files, Links) and assert Audio, Voice notes, Locations and Other are not rendered; in `tests/e2e/specs/history.spec.js` use Links instead of Files in the empty second conversation. Found during apply: both specs clicked tabs this change hides.
  - tdd: no — the e2e change follows the specified behaviour; it runs against the dev stack, not in the unit suite.
  - Accept: the e2e suite passes against the local dev stack.
  - red: `npx playwright test` → 1 failed: specs/history.spec.js:28:1 › back and forward between conversations restore each tab

## 3. Empty conversation setting

- [x] 3.1 Add `src/composables/useConversationContent.js` (`contentByToken`, `check(tokens)`, `record(token, overview)`, `cancel()`), probing with `fetchShareOverview(token, 1, signal)` through `ConcurrencyLimiter(4)`; failures stay unknown. Tests in `tests/js/useConversationContent.test.js` with mocked API: stores true/false, skips known tokens, failure leaves unknown, `cancel` aborts pending probes and drops their results.
  - tdd: yes — new module.
  - red: `npx vitest run tests/js/useConversationContent.test.js` → Error: Failed to resolve import "../../src/composables/useConversationContent.js"
  - Accept: test file passes.
- [x] 3.2 Add the "Show conversations with nothing shared" checkbox to `src/components/SettingsPanel.vue` with prop `hideEmptyConversations` and event `update:hide-empty-conversations`. Tests in `tests/js/components/SettingsPanel.test.js`: checked by default; unchecking emits `true`.
  - tdd: yes — new UI contract.
  - red: `npx vitest run tests/js/components/SettingsPanel.test.js` → TypeError: Cannot read properties of undefined (reading 'find')
  - Accept: SettingsPanel test file passes.
- [x] 3.3 In `src/App.vue`: read/write `talk_browser.hideEmptyConversations` with the existing storage helpers; wire `SettingsPanel`; call `check` when the preference is true and conversations are loaded, `cancel` when it turns false; `record` the open conversation's overview; filter `filteredConversations` on `false` entries except Note to self and `selectedToken`. Tests in `App.test.js`: empty conversation hidden once probed; unknown stays listed; Note to self and open conversation stay; preference read from and written to `localStorage`; storage error defaults to showing all; no probe requests while the toggle is checked.
  - tdd: yes — spec scenarios map one to one.
  - red: `npx vitest run tests/js/components/App.test.js -t 'hide empty conversations'` → AssertionError: expected [ 'A', 'B', 'C', 'G' ] to deeply equal [ 'A', 'B', 'G' ]
  - Accept: App test file passes.
- [x] 3.4 Register `t('talk_browser', 'Show conversations with nothing shared')` in `src/l10n-strings.js` and add French "Afficher les conversations sans contenu partagé" to `l10n/fr.json` and `l10n/fr.js`.
  - tdd: no — covered by existing l10n sync test.
  - Accept: `npx vitest run tests/js/l10nSync.test.js` passes.

## 4. Integration

- [x] 4.1 Run the full suite, lint and build.
  - tdd: no — verification only.
  - Accept: `npm test`, `npm run lint` and `npm run build` all exit 0.
- [x] 4.2 Check in a running instance: open a conversation with only files and see only Overview, Files and Links tabs; uncheck the new setting and see empty conversations leave the list while Note to self stays.
  - tdd: no — manual check of the integrated UI.
  - Accept: both observations hold; screenshot attached to the PR.

## Workflow follow-up

- Open the PR, verify CI green on its head SHA, archive the change, verify the applied delta, merge on explicit request.
