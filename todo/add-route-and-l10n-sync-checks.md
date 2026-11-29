---
slug: add-route-and-l10n-sync-checks
title: Test the hand-kept syncs between routes, tabs and translations
created: 2026-11-28
source: testing-strategy review on 2026-11-28; step 5 of its plan
---

## Why

Three pairs of files must be kept in sync by hand, and only comments say so:

- `talk_browser/appinfo/routes.php` `$tabPattern` and the `TABS[].id` values in
  `talk_browser/src/constants.js` ("IMPORTANT: Keep in sync"). A tab missing
  from the pattern makes its deep link `/{token}/{tab}` return 404 on reload.
- `talk_browser/src/l10n-strings.js` and the labels in `constants.js` (`TABS[].label`,
  `SORT_OPTIONS[*][].label`). A label missing from the registry is never
  extracted, so it stays untranslated.
- The 106 `t('talk_browser', ...)` calls in `src/` and `talk_browser/l10n/fr.json`.
  A missing French entry shows English to French users.

## What

Static Vitest checks in the style of `tests/js/licence.test.js`, which read the
files without running the app:

- `talk_browser/tests/js/routesSync.test.js`: parse `$tabPattern` from
  `routes.php` and the tab ids from `constants.js`, and assert the sets are
  equal. Also assert the `{token}` pattern does not match `api`.
- `talk_browser/tests/js/l10nSync.test.js`:
  - every label in `constants.js` appears as a `t()` literal in
    `l10n-strings.js`
  - every `t('talk_browser', '<literal>')` string in `src/` has a key in
    `l10n/fr.json`

## Open questions

- Should a missing French translation fail CI, or only list the gaps?
- Include `n()` plural calls and PHP-side strings in
  `templates/` and `lib/`?
- Parse `constants.js` with a regex, or import it? It imports nothing at
  runtime, so an import may work in the `node` environment.
