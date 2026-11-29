---
slug: fix-lint-warnings
title: Clear the 55 ESLint warnings and keep lint at zero
created: 2026-11-28
source: user request on 2026-11-28, from the annotations on the CI run for main at 8fb9215; counts from `npx eslint --ext .js,.vue src/` on that commit
---

## Why

`npm run lint` passes on main with 0 errors and 55 warnings. GitHub shows them
as annotations on every CI run, where they bury the warnings that matter
(the Node.js 20 deprecation notices on the same run). Nothing stops the count
from growing: the `lint` job fails only on errors, so each change can add
warnings unnoticed.

The 55 warnings, by rule (48 JSDoc, 7 Vue style):

| Rule | Count | Where |
|---|---|---|
| `jsdoc/require-jsdoc` | 13 | `App.vue` (9: lines 238, 243, 271, 283, 348, 352, 356, 438, 468), `useSharedItems.js` (3), `useConversations.js` (1) |
| `jsdoc/check-tag-names` | 13 | `@returns` where the config prefers `@return`: `api/talk.js` (8), `utils/url.js` (3), `utils/concurrency.js`, `utils/sort.js` |
| `jsdoc/require-param` | 13 | `LinkList.vue` (4), `useListBehavior.js` (3), `AudioList.vue`, `ConversationPicker.vue`, `FileList.vue`, `GenericList.vue`, `MediaGallery.vue`, `api/talk.js` |
| `jsdoc/require-param-description` | 7 | `api/talk.js` (4), `utils/url.js` (2), `utils/concurrency.js` |
| `vue/html-self-closing` | 5 | `<img/>` in `LinkList.vue:19`, `MediaGallery.vue:20,111`, `OverviewPanel.vue:50,65` |
| `jsdoc/check-types` | 2 | `@returns {Object}` in `api/talk.js:44,60` |
| `vue/order-in-components` | 2 | `computed` and `watch` after `created` in `LinkList.vue:143,159` |

ESLint marks 48 as auto-fixable, but `--fix` only renames tags and types,
moves component options and inserts empty JSDoc stubs. The stubs then raise
`require-param-description` instead, so the `require-jsdoc` and
`require-param` warnings need written comments.

## What

- Run `npm run lint:fix` for the mechanical rules: `check-tag-names`,
  `check-types`, `html-self-closing`, `order-in-components`. Review the diff;
  it must change no behaviour.
- Write the missing JSDoc by hand: a one-line summary and a described
  `@param` for each function the rules flag, and descriptions for the
  existing bare `@param` tags. Keep them short and accurate to the code.
- Make lint fail on warnings, so the count stays at zero: `"lint": "eslint
  --ext .js,.vue src/ --max-warnings 0"` in `talk_browser/package.json`. The
  CI `lint` job runs `npm run lint`, so it then fails on any new warning.
- Spec: MODIFIED "Lint runs on push and pull request" in `ci-cd-pipeline`,
  adding a scenario that a warning fails the `lint` check.
- Proof: `npx eslint --ext .js,.vue src/` reports 0 problems; `npm test`,
  `npm run test:coverage` and `npm run build` still pass; one deliberately
  added warning makes `npm run lint` exit 1.

## Open questions

- Is `--max-warnings 0` wanted, or should CI only report the count? A zero
  gate makes every future warning block a merge.
- Keep the config's `@return` preference, or switch the rule to accept
  `@returns`, which most of the code already uses? Switching is a one-line
  config change instead of 13 edits.
- Lint `tests/` too? `npm run lint` covers `src/` only today.
- The same CI run shows "Node.js 20 is deprecated" for `actions/checkout@v4`
  and `actions/setup-node@v4`. Those belong to `upgrade-node-24`, not here.
