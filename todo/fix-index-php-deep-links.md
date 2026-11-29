---
slug: fix-index-php-deep-links
title: Open /index.php/ deep links on the right conversation and tab
created: 2026-11-28
source: test batch of 2026-11-28; found by add-e2e-smoke-tests (PR #17), checked in source on main after PR #17 merged
---

## Why

Nextcloud serves every app page both with and without `/index.php/` when
pretty URLs are on. `App.vue` only understands the form it generates itself.

`talk_browser/src/App.vue:235` sets the base path once:

```js
const BASE = generateUrl('/apps/talk_browser').replace(/\/$/, '')
```

With pretty URLs on, `BASE` is `/apps/talk_browser`. `parsePath()`
(`talk_browser/src/App.vue:237-245`) strips it with
`pathname.replace(BASE, '')`, which replaces the first match anywhere in the
path. For `/index.php/apps/talk_browser/{token}/{tab}` that leaves
`/index.php/{token}/{tab}`, so:

- `token` is `"index.php"` and `{token}` is read as the tab, which fails
  `VALID_TABS` (line 243), so `tab` is `null`
- `loadConversations("index.php")` finds no such conversation and selects
  Note to Self (`talk_browser/src/composables/useConversations.js:38-41`)
- the URL is then rewritten to Note to Self's path, so the deep link is lost

Links with `/index.php/` come from old bookmarks, from pages saved while
pretty URLs were off, and from server-side URLs that keep the front
controller. The e2e specs added by PR #17 use the pretty form only
(`talk_browser/tests/e2e/helpers.js:36-43`), so they do not catch this.

## What

- Make `parsePath()` accept both forms: strip an optional `/index.php` after
  the web root, then the app prefix, anchored at the start of the path rather
  than `String.replace` on the first match.
- Keep `updatePath()` writing the form `generateUrl` returns, so the address
  bar settles on one form after the first navigation.
- Tests: unit tests for `parsePath()` on both forms, with and without a
  subdirectory web root, with `@nextcloud/router` mocked. This may mean moving
  `parsePath`/`updatePath` out of `setup()` into `src/utils/`, where the
  coverage gate in `talk_browser/vitest.config.js` would measure them. Optionally, an e2e flow in
  `talk_browser/tests/e2e/` that opens the `/index.php/` form.

## Open questions

- Also handle the reverse case (pretty URLs off, a link without
  `/index.php/`)? Nextcloud may not serve that path at all without rewrites;
  check on the dev stack before adding code for it.
- On load, should the app replace an `/index.php/` URL with the pretty form,
  or leave the user's URL as it came?
- Spec home: a new requirement in `url-routing` for deep-link parsing, or a
  MODIFIED one in `browser-history-navigation`, whose popstate scenario
  already relies on `parsePath()`?
