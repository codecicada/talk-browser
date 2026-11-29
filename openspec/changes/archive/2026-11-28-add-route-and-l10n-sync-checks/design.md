# Design

## Context

See proposal.md - Why. The tab ids live in three places, not the two the `url-routing` spec names: `$tabPattern` in `appinfo/routes.php`, `TABS` in `src/constants.js` and `VALID_TABS` in `src/App.vue`. `src/constants.js` imports nothing, so it loads in Vitest's `node` environment. `src/` has no `n()` call today. `l10n/fr.json` and `l10n/fr.js` are both compiled from `translationfiles/fr/talk_browser.po`. The routes comment claimed `$tokenPattern` excludes `api`; `[a-z0-9]+` matches `api`.

## Decision 1: Static file checks, in the style of `licence.test.js`

**Decision.** Two test files read the sources as text. `constants.js` is imported; `routes.php` and `App.vue` are parsed with regexes. `t('talk_browser', '<literal>')` and `n('talk_browser', '<singular>', '<plural>', …)` literals in `src/**/*.{js,vue}` are collected with a regex (either quote for the domain; `''`, `""` or a substitution-free template literal for the text) and unquoted with JS semantics. Plurals are looked up under `_<singular>_::_<plural>_`, as `@nextcloud/l10n` does. Each failure lists the missing ids or `file: "string"` pairs.

**Consequences.**
- A missing French translation fails `test-js`.
- Calls with a non-literal key (`t('talk_browser', tab.label)`) are skipped; the registry check covers the labels they receive.

**Alternatives.**
- *Report gaps without failing:* gaps would pile up unseen.
- *Run `translationtool.phar` in CI:* needs PHP and a Nextcloud tree.

## Decision 2: Test `/api/*` isolation, not "token never matches `api`"

**Decision.** The test builds the two token routes from `$tokenPattern` and `$tabPattern`, segment-anchored like Symfony, and asserts no `/api/…` URL declared in `routes.php` matches them; a placeholder in such a URL is tried with every tab id. The misleading comments in `routes.php` are corrected. `$tokenPattern` is unchanged.

**Consequences.** The guarantee that matters (no endpoint shadowed) is tested. `/apps/talk_browser/api` alone still serves the SPA with token `api`, which then reports an unknown conversation.

**Alternatives.** *A negative lookahead in `$tokenPattern`:* a routing change with no user benefit that this repository cannot test against Nextcloud's router.

## Decision 3: French for `No {noun} yet` omits the noun

**Decision.** `msgstr "Aucun élément pour l'instant"`. `{noun}` is an English word from `listBehaviorOptions.emptyNoun`, so keeping it would print mixed English and French.

**Consequences.** French users see a generic empty title. Translating `emptyNoun` at the call sites is a follow-up.

**Alternatives.** *`Pas encore de {noun}`:* reads as "Pas encore de files".
