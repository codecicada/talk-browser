# Tasks

Commands run from `talk_browser/`.

## 1. Search field label

- [x] 1.1 Write `tests/js/components/ContentTabs.test.js` with the real `@nextcloud/l10n` (not the stub): on the `media` tab the search field label is `Search Images & Video`; with `l10n/fr.json` registered it is `Rechercher Images & Vidéo`; neither contains `&amp;`.
  - tdd: yes — scenarios *Tab label with an ampersand in the search field* and *French* are observable at the component boundary
  - accept: the new tests fail on `Search Images &amp; Video` before 1.2
  - red: `npx vitest run tests/js/components/ContentTabs.test.js` → `AssertionError: expected 'Search Images &amp; Video' to be 'Search Images & Video'`
- [x] 1.2 Create `src/translate.js` exporting `t(app, text, vars, number)` that calls `translate` with `{ escape: false, sanitize: false }`, and import it in `src/components/ContentTabs.vue`.
  - tdd: yes — turns 1.1 green
  - accept: `npx vitest run tests/js/components/ContentTabs.test.js` passes

## 2. Other placeholders

- [x] 2.1 Add a test to `tests/js/translate.test.js`, real `@nextcloud/l10n`: `t('talk_browser', 'Open {name}', { name: 'a<b & "c"' })` returns `Open a<b & "c"`.
  - tdd: yes — scenario *Value with markup characters*
  - accept: fails before 2.2 only if the helper escapes or sanitizes; passes after 1.2
  - red: none — written after 1.2, so it passed first run; the same input through the library defaults returns `Open a&lt;b &amp; &quot;c&quot;` (probe with `translate` directly)
- [x] 2.2 Switch every other rendering module under `src/` (`App.vue`, components, `composables/useListBehavior.js`) to import `t` from `src/translate.js`. Leave `src/l10n-strings.js` on the library: it renders nothing.
  - tdd: no — same helper as 1.2; existing component tests cover each module and must stay green
  - accept: `grep -rln "from '@nextcloud/l10n'" src` lists only `src/translate.js` and `src/l10n-strings.js`; `npm test` and `npm run lint` pass

## Workflow follow-up

- Open the PR, verify CI green by name, archive, verify the applied delta. Merge only on request.
