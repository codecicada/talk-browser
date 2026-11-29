# Tasks

All commands run from `talk_browser/`.

## 1. Route sync check

- [x] 1.1 Write `talk_browser/tests/js/routesSync.test.js`: import `TABS`, parse `$tabPattern` and `$tokenPattern` from `appinfo/routes.php` and `VALID_TABS` from `src/App.vue`; assert the three id sets are equal and that no `/api/…` URL in `routes.php` matches `/{token}` or `/{token}/{tab}`. Verify: `npx vitest run tests/js/routesSync.test.js` is green on main, then red with `voice` removed from `$tabPattern`.
  - tdd: yes — main is in sync, so the red comes from a deliberately broken copy
  - red: `npx vitest run tests/js/routesSync.test.js` (with `voice` removed from `$tabPattern`) → `AssertionError: add these ids to $tabPattern in appinfo/routes.php: expected [ 'voice' ] to deeply equal []`
  - Acceptance: every failure names the ids or URLs to fix; `og-image` added to `$tabPattern` fails both the sync test and the `/api/*` test; an `/api/{tab}` route fails the `/api/*` test
- [x] 1.2 Correct the comments in `talk_browser/appinfo/routes.php` that claim `$tokenPattern` excludes `api`. Verify: `npx vitest run tests/js/routesSync.test.js` is green.
  - tdd: no — comment only
  - Acceptance: the comment names the real guarantee and the test that checks it; no route definition changes

## 2. l10n sync check

- [x] 2.1 Write `talk_browser/tests/js/l10nSync.test.js`: import `TABS` and `SORT_OPTIONS`; assert every label is a `t()` literal in `src/l10n-strings.js`; assert every `t()` and `n()` literal in `src/**/*.{js,vue}` has a non-empty entry in `l10n/fr.json` (plurals under `_<one>_::_<many>_`, two forms); assert `l10n/fr.js` registers the same translations. Verify: `npx vitest run tests/js/l10nSync.test.js` fails on main.
  - tdd: yes — the check is the red for 2.2
  - red: `npx vitest run tests/js/l10nSync.test.js` → `+   "src/composables/useListBehavior.js: \"No {noun} yet\"",`
  - Acceptance: a label removed from `l10n-strings.js`, a key removed from `fr.json`, and temporary `n()`, double-quoted-domain and template-literal calls each fail with the missing string named
- [x] 2.2 Add `No {noun} yet` → `Aucun élément pour l'instant` to `translationfiles/fr/talk_browser.po`, `translationfiles/templates/talk_browser.pot`, `l10n/fr.json` and `l10n/fr.js`. Verify: `npx vitest run tests/js/l10nSync.test.js` is green.
  - tdd: yes — 2.1 is the red
  - red: see 2.1
  - Acceptance: `fr.json` and `fr.js` hold the same entry

## 3. Verification

- [x] 3.1 Run `npm test`, `npm run lint` and `npm run build`. Verify: all pass.
  - tdd: no — verification only
  - Acceptance: 26 tests pass; lint reports nothing for the new files
