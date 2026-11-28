## Context

The Talk Browser app uses `t('talk_browser', ...)` from `@nextcloud/l10n` across all 9 Vue components (~79 call sites). However, no translation files or extraction tooling exists — the app is English-only. Nextcloud's l10n system expects apps to ship a `l10n/` directory containing compiled JSON translation files, generated from `.po` files via Nextcloud's `translationtool`.

The standard Nextcloud app l10n pipeline is:
1. Extract strings from source into a `.pot` template (using `translationtool.phar`)
2. Translators create per-language `.po` files (manually or via Transifex)
3. Compile `.po` → JSON and place in `l10n/<lang>.json` + `l10n/<lang>.js`
4. Nextcloud core automatically loads the correct `l10n/<lang>.json` for the user's locale

One complication: `constants.js` stores tab labels and sort option labels as plain strings, then wraps them with `t()` at render time. Static extraction tools cannot discover these strings from dynamic `t('talk_browser', variable)` calls — they need literal string arguments.

## Goals / Non-Goals

**Goals:**
- Set up the full l10n extraction and compilation pipeline so translations can be produced
- Ensure all ~79 existing translatable strings are discoverable by the extraction tool
- Ship a working French (fr) translation as proof that the pipeline works end-to-end
- Make the workflow repeatable: a single command extracts and compiles translations

**Non-Goals:**
- Transifex integration or CI automation for translation management
- Comprehensive translations for multiple languages (only French as a proof-of-concept)
- Plural form support (`n()`) — the app has no plural strings currently
- PHP-side translations — the PHP layer has no user-facing strings
- Right-to-left (RTL) layout support

## Decisions

### 1. Use `translationtool.phar` for string extraction

**Choice**: Nextcloud's official `translationtool.phar` rather than generic gettext tools or custom scripts.

**Rationale**: It understands Nextcloud's `t()` / `n()` conventions natively, produces output in the exact format Nextcloud expects (`l10n/<lang>.json` and `l10n/<lang>.js`), and is what every other Nextcloud app uses. Alternatives like `xgettext` or `vue-gettext` would require custom configuration and produce non-standard output.

### 2. Translatable-strings registry file for dynamic `t()` calls

**Choice**: Create a `src/l10n-strings.js` file that contains dummy `t()` calls for all strings defined in `constants.js` (tab labels, sort labels). This file is never imported at runtime — it exists solely for the extraction tool to discover these strings.

**Rationale**: The alternative is refactoring `constants.js` to wrap every string in `t()` at definition time, but that would execute translations at module load (before the locale is ready) and break the current pattern where `t()` is called at render time. A registry file is the standard Nextcloud approach for this problem.

### 3. Makefile as the build interface

**Choice**: A `Makefile` in the `talk_browser/` directory with `l10n-extract` and `l10n-compile` targets, plus a convenience npm script.

**Rationale**: Makefiles are the standard convention across Nextcloud apps for l10n tooling. An npm script (`npm run l10n:extract`) wraps the make target for developer convenience.

### 4. French as the first translation

**Choice**: Ship `fr` (French) as the initial translation.

**Rationale**: The developer speaks French, making it possible to produce a quality translation rather than machine-generated text. One real translation validates the entire pipeline.

## Risks / Trade-offs

- **[Risk] `translationtool.phar` requires PHP on the dev machine** → Mitigation: The Docker container already has PHP; the Makefile can optionally run extraction inside the container.
- **[Risk] Registry file for dynamic strings can drift from `constants.js`** → Mitigation: Add a comment in both files cross-referencing each other; the tasks include a verification step.
- **[Risk] `.po` files are large and manual to maintain without Transifex** → Mitigation: For now, only French is maintained manually. Transifex integration is a future change.
