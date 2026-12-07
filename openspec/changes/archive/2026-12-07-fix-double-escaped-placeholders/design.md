# Design

## Context

Every component imports `translate as t` from `@nextcloud/l10n` and renders the result through Vue text interpolation or attribute bindings. `translate` defaults to `{ escape: true, sanitize: true }`: it HTML-escapes each placeholder value, then runs DOMPurify. Vue escapes the result again, so `&` shows as `&amp;`. No `src/` file uses `v-html` or `innerHTML`. `src/l10n-strings.js` calls `t()` only so the extraction tool sees constant labels; it renders nothing.

## Decision

Extend the existing seam, the `t` each module imports. A new `src/translate.js` exports `t(app, text, vars, number)`, which calls `@nextcloud/l10n`'s `translate` with `{ escape: false, sanitize: false }`. Every rendering module imports `t` from it instead of from the library. Scenario: *Placeholder values render literally* (all three).

Call sites keep the `t('talk_browser', '...')` form, so `tests/js/l10nSync.test.js` and the translation tool still find every literal.

## Consequences

- Placeholder values reach Vue unescaped; Vue's own escaping is the one layer, as for any other bound string.
- A future `v-html` of a translated string with user values would be unsafe. Such a call must use the library's `translate` directly, with its defaults.
- Component tests that mock `@nextcloud/l10n` keep working: the helper calls the mocked `translate`.

## Alternatives

- Pass `{ escape: false }` at each call site: ten call sites to keep in step, and `sanitize` would still turn `&` into `&amp;` whenever the value also holds `<`.
- Keep `escape: true` and decode entities before rendering: undoes the library's work after the fact and hides the next case.
- Fix only `ContentTabs.vue`: leaves the same `&amp;` in the overview "See all" labels, file names and search terms.
