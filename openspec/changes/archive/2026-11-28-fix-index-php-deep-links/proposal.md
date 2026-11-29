# Proposal

**TL;DR**
- `/index.php/apps/talk_browser/{token}/{tab}` opens Note to Self instead of the linked conversation.
- `parsePath()` strips the app prefix with a first-match `String.replace`, so `index.php` becomes the token.
- Parse the path in a pure, tested helper that accepts both forms.

## Why

Nextcloud serves app pages with and without `/index.php/`. Old bookmarks and server-side URLs keep the front controller, and the app loses those deep links.

## What Changes

- New `src/utils/path.js`: `parseAppPath()` matches the web root, an optional `/index.php` and the app prefix, anchored at the start; `buildAppPath()` builds the `generateUrl` form.
- `App.vue` calls both; `updatePath()` keeps writing the `generateUrl` form.
- Unit tests and one Playwright flow for the `/index.php/` form.

## Capabilities

### New Capabilities

### Modified Capabilities
- `url-routing`: deep links parse in both forms.

## Non-goals

- Links without `/index.php/` when pretty URLs are off.
- Rewriting the URL on load beyond the existing `replaceState`.

## Impact

`src/App.vue`, `src/utils/path.js`, `tests/js/`, `tests/e2e/specs/`.
