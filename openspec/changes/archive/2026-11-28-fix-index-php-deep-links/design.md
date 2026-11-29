# Design

## Context

See proposal.md - Why. `App.vue` sets `BASE = generateUrl('/apps/talk_browser')`, which is `{webroot}/apps/talk_browser` with pretty URLs on. `parsePath()` runs `pathname.replace(BASE, '')`, which removes the first match anywhere. For `/index.php/apps/talk_browser/{token}/links` the rest is `index.php/{token}/links`: the token is `index.php`, the tab fails `VALID_TABS`, `loadConversations('index.php')` falls back to Note to Self, and the mount-time `replaceState` writes Note to Self's path. Both helpers live inside `setup()`, outside the `src/utils/**` coverage gate.

## Decision 1: Pure helpers in `src/utils/path.js`, inputs passed in

**Decision.** `parseAppPath(pathname, root, validTabs)` builds `^{escaped root}(?:/index\.php)?/apps/talk_browser(?:/(.*))?$` and returns `{ token, tab }`; no match, an empty segment or a malformed percent-escape gives `null`. `root` is `getRootUrl()`, so it holds the web root (`''` or `/nextcloud`) and never `/index.php`. `buildAppPath(base, token, tab)` returns `{base}/{encoded token}/{tab ?? 'overview'}` or `{base}/`. `App.vue` passes `getRootUrl()`, its own `BASE` and `VALID_TABS`; `VALID_TABS` stays in `App.vue`, so `routesSync.test.js` is unchanged.

**Consequences.**
- Both forms parse whatever the pretty-URL setting is; the address bar settles on the `generateUrl` form through the existing mount-time `replaceState`.
- The 100% coverage gate measures the parsing.
- No `@nextcloud/router` mock is needed in the unit test.

**Alternatives.**
- *Keep `replace` and strip `/index.php` first:* still first-match, still untested inside `setup()`.
- *Import `generateUrl` inside `path.js`:* the test would need a router mock per web-root case.

## Decision 2: One Playwright flow for the front-controller form

**Decision.** `tests/e2e/specs/index-php-deep-link.spec.js` opens `/index.php/apps/talk_browser/{token}/links` and expects the seeded conversation, the selected Links tab and the seeded link.

**Consequences.** The nightly E2E job catches a regression in the real Nextcloud routing; the existing pretty-form flow is unchanged.

**Alternatives.** *Unit tests only:* would not prove Nextcloud serves the `/index.php/` path to the SPA shell.
