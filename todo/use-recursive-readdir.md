---
slug: use-recursive-readdir
title: Use recursive readdirSync in the l10n sync test
created: 2026-11-29
source: split out of upgrade-node-24 during explore on 2026-11-29; code checked on main at fd7c3b6
---

## Why

`talk_browser/tests/js/l10nSync.test.js:16-19` walks `src/` with a
hand-written recursive `walk` helper, because `readdirSync(dir, { recursive:
true })` needs Node.js >= 20.1. Once `upgrade-node-24` lands, `engines` sets
`node >=24.0.0` and CI runs Node 24 from `.nvmrc`, so the built-in option is
safe and the helper is dead weight.

It was kept out of `upgrade-node-24` so that change stays about the runtime.

## What

- Replace `walk` with `readdirSync(appRoot + dir, { recursive: true })`,
  keep only `.js` and `.vue` paths, prefix them with `dir/`, and keep the
  `.sort()` so the file list order stays stable.
- Proof: `npm test` and `npm run test:coverage` pass in `talk_browser/`, and
  the test still finds the same source files (compare the list before and
  after).

## Open questions

- Wait for `upgrade-node-24` to merge first: before that, `engines` still
  allows Node 20.0, where the option is missing.
- Does this deserve its own change, or is it small enough to fold into the
  next change that touches `tests/js/`?
