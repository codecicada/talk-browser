# Proposal

**TL;DR**
- Tab ids, the label registry and the French catalogue are synced by hand; only comments say so.
- Static Vitest checks read the files and name every missing id or string.
- Fix what they find: one untranslated string, a false routes comment.

## Why

A tab missing from `$tabPattern` 404s on reload. An unregistered label is never extracted. A string missing from `fr.json` shows English.

## What Changes

- `routesSync.test.js`: `$tabPattern`, `TABS[].id` and `VALID_TABS` are equal; no `/api/*` route matches the token routes.
- `l10nSync.test.js`: labels registered; every `t()`/`n()` literal in `src/` translated; `fr.js` equals `fr.json`.
- French for `No {noun} yet`.

## Capabilities

### New Capabilities

### Modified Capabilities
- `url-routing`: tab sync tested.
- `l10n-infrastructure`: registry coverage tested.
- `l10n-french`: catalogue coverage tested.

## Non-goals

- PHP strings in `templates/` and `lib/`; translating `emptyNoun`.

## Impact

`talk_browser/tests/js/`, `l10n/`, `translationfiles/`, `appinfo/routes.php` comments.
