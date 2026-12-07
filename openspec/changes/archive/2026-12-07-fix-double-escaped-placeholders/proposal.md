# Proposal

**TL;DR**
- The Images & Video search field reads `Search Images &amp; Video`.
- `@nextcloud/l10n` HTML-escapes placeholder values; Vue escapes again when it renders.
- Translated strings with placeholders render `&`, `<`, `"` and `'` literally, in English and French.

## Why

Every translated string with a placeholder shows HTML entities when the value holds `&`, `<`, `"` or `'`: the tab label above, the overview "See all" labels, file names and search terms.

## What Changes

- Translations rendered as text no longer HTML-escape or sanitize their placeholder values.
- A component test, run against the real `@nextcloud/l10n`, fails if `&amp;` comes back.

## Non-goals

- Changing any source string or French translation.
- Rendering translated strings as HTML.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `l10n-infrastructure`: adds that translated text renders placeholder values literally.

## Impact

`src/` components and `useListBehavior.js`, one new `src/` helper, JS tests.
