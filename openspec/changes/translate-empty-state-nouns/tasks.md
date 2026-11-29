# Tasks

All commands run from `talk_browser/`.

## 1. Tests

- [x] 1.1 In `talk_browser/tests/js/useListBehavior.test.js`, replace `emptyNoun: 'files'` with `emptyTitle: 'No files yet'` and assert the fallback without `emptyTitle` is `Aucun élément pour l'instant` under a French bundle registered with `@nextcloud/l10n` `register`. Verify: `npx vitest run tests/js/useListBehavior.test.js` fails.
  - tdd: yes — red for 2.1
  - red: `npx vitest run tests/js/useListBehavior.test.js` → `AssertionError: expected 'No items yet' to be 'No files yet'` and `AssertionError: expected 'No items yet' to be 'Aucun élément pour l\'instant'`
  - Acceptance: one test asserts the option is returned as is; one asserts the translated fallback
- [x] 1.2 Add `useTranslations(table)` to `talk_browser/tests/js/components/stubs.js` so the l10n stub can translate through a table, reset after each test.
  - tdd: no — test helper; 1.3 exercises it
  - Acceptance: tests that never call it still see English
- [x] 1.3 Assert each list's French empty title under `l10n/fr.json`: `FileList.test.js`, `MediaGallery.test.js`, `LinkList.test.js` (separate, self-contained test), new `AudioList.test.js` (audio and voice). Verify: `npx vitest run tests/js/components` fails on each.
  - tdd: yes — red for 2.2
  - red: `npx vitest run tests/js/components` → `AssertionError: expected 'Aucun élément pour l\'instant' to be 'Aucune note vocale pour l\'instant'` (5 failed: audio, voice, files, links, images or videos)
  - Acceptance: each failure shows `Aucun élément pour l'instant` received instead of the list's sentence

## 2. Code and catalogues

- [x] 2.1 In `talk_browser/src/composables/useListBehavior.js`, return `options.emptyTitle` or `t('talk_browser', 'No items yet')`; update the header comment. Verify: `npx vitest run tests/js/useListBehavior.test.js` is green.
  - tdd: yes — 1.1 is the red
  - red: see 1.1
  - Acceptance: no `emptyNoun` or `No {noun} yet` in the file
- [x] 2.2 Replace `emptyNoun` with `emptyTitle: t('talk_browser', '<sentence>')` in `FileList.vue`, `MediaGallery.vue`, `AudioList.vue`, `LinkList.vue` (that option only). Verify: `npx vitest run tests/js/components` is green.
  - tdd: yes — 1.3 is the red
  - red: see 1.3
  - Acceptance: each English key matches an existing `fr.json` key exactly
- [x] 2.3 Replace `No {noun} yet` with `No items yet` → `Aucun élément pour l'instant` in `translationfiles/templates/talk_browser.pot`, `translationfiles/fr/talk_browser.po`, `l10n/fr.json`, `l10n/fr.js`. Verify: `npx vitest run tests/js/l10nSync.test.js` is green.
  - tdd: no — `l10nSync.test.js` already guards the catalogue; 2.1 makes the new key required
  - Acceptance: `grep -rn "No {noun} yet" src l10n translationfiles` prints nothing

## 3. Verification

- [x] 3.1 Run `npm test`, `npm run test:coverage`, `npm run lint` and `npm run build`. Verify: all pass.
  - tdd: no — verification only
  - Acceptance: no failures (194 tests pass); `npm run lint` clean
