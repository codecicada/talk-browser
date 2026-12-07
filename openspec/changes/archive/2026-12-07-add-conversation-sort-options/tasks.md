# Tasks

Commands run from `talk_browser/`.

## 1. Sort helper

- [x] 1.1 Write `tests/js/conversationSort.test.js` covering each scenario under *Conversation sort orders* and *Note to self stays first*: the four orders, missing `lastActivity` last, accent- and case-insensitive names, stable ties, Note to self first under every order, input array not mutated, `isConversationSort` accepting the four ids and rejecting others.
  - tdd: yes — pure function with spec scenarios that map one-to-one to cases
  - accept: `npx vitest run tests/js/conversationSort.test.js` fails because the module does not exist
  - red: `npx vitest run tests/js/conversationSort.test.js` → `Error: Cannot find module '../../src/utils/conversationSort.js'`
- [x] 1.2 Create `src/utils/conversationSort.js` exporting the order ids, `DEFAULT_CONVERSATION_SORT` (`recent`), `isConversationSort()` and `sortConversations()` (design decision 2).
  - tdd: yes — turns 1.1 green
  - accept: `npx vitest run tests/js/conversationSort.test.js` passes; `npm run test:coverage` keeps `src/utils/**` at 100%

## 2. Settings control

- [x] 2.1 Add tests to `tests/js/components/SettingsPanel.test.js`: four radios render under "Sort conversations", the one matching the `conversationSort` prop is checked, selecting one emits `update:conversation-sort` with its id.
  - tdd: yes — scenario *User changes the sort order* is observable at the component boundary
  - accept: new tests fail before 2.2
  - red: `npx vitest run tests/js/components/SettingsPanel.test.js` → `Error: [vue-test-utils]: find did not return .settings-panel__sort legend, cannot call text() on empty Wrapper`
- [x] 2.2 Add the `conversationSort` prop, the radio group and the emit to `src/components/SettingsPanel.vue` (design decision 4).
  - tdd: yes — turns 2.1 green
  - accept: `npx vitest run tests/js/components/SettingsPanel.test.js` passes

## 3. Wire preference and list

- [x] 3.1 Add tests to `tests/js/components/App.test.js`: default order is Recent activity with no stored value; a stored valid value is used; an unknown stored value falls back to Recent activity; `localStorage` throwing on read and write does not break the change; `update:conversation-sort` reorders the list passed to `ConversationPicker` and writes `talk_browser.conversationSort`; group filter still applies.
  - tdd: yes — scenarios under *Persist sort preference* and *Recent activity is the default*
  - accept: new tests fail before 3.2
  - red: `npx vitest run tests/js/components/App.test.js` → `AssertionError: expected undefined to be 'recent' // Object.is equality`
- [x] 3.2 In `src/App.vue`, read and write `talk_browser.conversationSort` beside the group preference, pass it to `SettingsPanel`, and make `filteredConversations` filter then call `sortConversations()` (design decisions 1, 3). Note to self ordering is now owned by the sort; `useConversations.load()` keeps prepending it only to guarantee presence, and its comment says so (design decision 5 — refactors the owner rather than duplicating the rule).
  - tdd: yes — turns 3.1 green
  - accept: `npx vitest run tests/js/components/App.test.js` passes

## 4. Translations

- [x] 4.1 Add "Sort conversations", "Recent activity", "Unread first" to `src/l10n-strings.js` ("Name A→Z" and "Name Z→A" already exist for list sorts and are reused), add them to `translationfiles/templates/talk_browser.pot`, and add French to `translationfiles/fr/talk_browser.po`, `l10n/fr.js`, `l10n/fr.json`.
  - tdd: no — `l10nSync.test.js` already checks the files agree
  - accept: `npx vitest run tests/js/l10nSync.test.js` passes; French settings show translated labels

## 5. Integration

- [x] 5.1 Run the full suite, lint and build.
  - tdd: no — verification only
  - accept: `npm run lint`, `npm run test:coverage` and `npm run build` all exit 0
- [x] 5.2 Check in a running Nextcloud: open Settings, pick each order, reload, confirm the list and the selected radio match; Note to self stays first.
  - tdd: no — manual check of the real UI
  - accept: observed behaviour matches every scenario in the delta spec
  - result: local NC 31 + Talk, 7 conversations (names with case/accents, distinct activity, 3 with unread). Default Recent activity, Name A→Z, Name Z→A and Unread first each gave the expected order with Note to self first; the choice was saved under `talk_browser.conversationSort`, restored after reload (list and radio), and search kept the sorted order.

## Workflow follow-up

- Open the PR, verify CI green on the head SHA, archive, verify the applied delta.
- Merge only on explicit request; then list unreleased shipped changes per AGENTS.md.
