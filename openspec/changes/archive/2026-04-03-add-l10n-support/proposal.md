## Why

The Talk Browser app is fully instrumented for translation — all 79 user-facing strings across 9 Vue components use `t('talk_browser', ...)` via `@nextcloud/l10n`. However, no translation infrastructure exists: there are no `.pot` templates, no `.po` translation files, no `l10n/` directory with compiled JSON, and no extraction tooling. The app currently runs in English only, which limits its usefulness for Nextcloud's international user base.

## What Changes

- Add `@nextcloud/l10n` as a direct dependency (currently only a transitive dep via `@nextcloud/vue`)
- Create a `Makefile` with targets to extract translatable strings into a `.pot` file and compile `.po` files to JSON
- Set up the `l10n/` directory structure with the initial `.pot` template
- Ensure hardcoded string literals in `constants.js` (tab labels, sort option labels) are discoverable by static extraction tools by adding a translatable-strings registry file
- Add an npm script (`l10n:extract`) for convenience
- Add a French (`fr`) translation as the first non-English locale to validate the pipeline end-to-end

## Capabilities

### New Capabilities
- `l10n-infrastructure`: Translation extraction tooling, `l10n/` directory structure, Makefile targets, and the string-discovery mechanism for dynamic `t()` calls
- `l10n-french`: Initial French translation file covering all current strings

### Modified Capabilities

## Impact

- **New files**: `Makefile`, `l10n/` directory (`.pot`, `.po`, `.json` files), translatable-strings registry
- **Modified files**: `package.json` (new dependency + script), possibly `constants.js` (string discovery comments)
- **Dependencies**: `@nextcloud/l10n` added as direct dependency
- **No breaking changes** — the app continues to work in English as before; translations are additive
