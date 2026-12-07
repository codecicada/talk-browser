# Tasks

Commands run from `talk_browser/`.

## 1. Sort helper

- [ ] 1.1 Write `tests/js/conversationSort.test.js` covering each scenario under *Conversation sort orders* and *Note to self stays first*: the four orders, missing `lastActivity` last, accent- and case-insensitive names, stable ties, Note to self first under every order, input array not mutated, `isConversationSort` accepting the four ids and rejecting others.
  - tdd: yes — pure function with spec scenarios that map one-to-one to cases
  - accept: `npx vitest run tests/js/conversationSort.test.js` fails because the module does not exist
- [ ] 1.2 Create `src/utils/conversationSort.js` exporting the order ids, `DEFAULT_CONVERSATION_SORT` (`recent`), `isConversationSort()` and `sortConversations()` (design decision 2).
  - tdd: yes — turns 1.1 green
  - accept: `npx vitest run tests/js/conversationSort.test.js` passes; `npm run test:coverage` keeps `src/utils/**` at 100%

## 2. Settings control

- [ ] 2.1 Add tests to `tests/js/components/SettingsPanel.test.js`: four radios render under "Sort conversations", the one matching the `conversationSort` prop is checked, selecting one emits `update:conversation-sort` with its id.
  - tdd: yes — scenario *User changes the sort order* is observable at the component boundary
  - accept: new tests fail before 2.2
- [ ] 2.2 Add the `conversationSort` prop, the radio group and the emit to `src/components/SettingsPanel.vue` (design decision 4).
  - tdd: yes — turns 2.1 green
  - accept: `npx vitest run tests/js/components/SettingsPanel.test.js` passes

## 3. Wire preference and list

- [ ] 3.1 Add tests to `tests/js/components/App.test.js`: default order is Recent activity with no stored value; a stored valid value is used; an unknown stored value falls back to Recent activity; `localStorage` throwing on read and write does not break the change; `update:conversation-sort` reorders the list passed to `ConversationPicker` and writes `talk_browser.conversationSort`; group filter still applies.
  - tdd: yes — scenarios under *Persist sort preference* and *Recent activity is the default*
  - accept: new tests fail before 3.2
- [ ] 3.2 In `src/App.vue`, read and write `talk_browser.conversationSort` beside the group preference, pass it to `SettingsPanel`, and make `filteredConversations` filter then call `sortConversations()` (design decisions 1, 3). Note to self ordering is now owned by the sort; `useConversations.load()` keeps prepending it only to guarantee presence, and its comment says so (design decision 5 — refactors the owner rather than duplicating the rule).
  - tdd: yes — turns 3.1 green
  - accept: `npx vitest run tests/js/components/App.test.js` passes

## 4. Translations

- [ ] 4.1 Add "Sort conversations", "Recent activity", "Name A–Z", "Name Z–A", "Unread first" to `src/l10n-strings.js`, regenerate `translationfiles/templates/talk_browser.pot`, and add French to `translationfiles/fr/talk_browser.po`, `l10n/fr.js`, `l10n/fr.json`.
  - tdd: no — `l10nSync.test.js` already checks the files agree
  - accept: `npx vitest run tests/js/l10nSync.test.js` passes; French settings show translated labels

## 5. Integration

- [ ] 5.1 Run the full suite, lint and build.
  - tdd: no — verification only
  - accept: `npm run lint`, `npm run test:coverage` and `npm run build` all exit 0
- [ ] 5.2 Check in a running Nextcloud: open Settings, pick each order, reload, confirm the list and the selected radio match; Note to self stays first.
  - tdd: no — manual check of the real UI
  - accept: observed behaviour matches every scenario in the delta spec

## Workflow follow-up

- Open the PR, verify CI green on the head SHA, archive, verify the applied delta.
- Merge only on explicit request; then list unreleased shipped changes per AGENTS.md.
