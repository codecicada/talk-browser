# Tasks

All commands run from `talk_browser/`. Lint baseline is 55 warnings and 0 errors.

## 1. Mechanical fixes

- [x] 1.1 Run `npm run lint:fix` and keep only the edits to rename tags, rename types, self-close `<img>` and reorder component options. Revert any empty JSDoc stub it inserts. Verify: `npx eslint --ext .js,.vue src/` reports no `check-tag-names`, `check-types`, `html-self-closing` or `order-in-components` warnings. Acceptance: `git diff` changes no executable line except option order in `LinkList.vue`.
  - tdd: no — auto-fix with no behaviour change; the existing suite in 1.2 covers it
  - note: the inserted stubs were kept and filled in by tasks 2.1–2.4 instead of reverted; the end state is the same
- [x] 1.2 Check that the `LinkList.vue` option reorder and the `<img/>` changes are behaviour-neutral. Verify: `npm test` passes. Acceptance: same test count as before, 0 failures.
  - tdd: no — runs the existing tests, writes no new code

## 2. Hand-written JSDoc

- [x] 2.1 Add JSDoc to the 9 functions in `src/App.vue` flagged by `require-jsdoc`. Verify: eslint on that file shows 0 warnings. Acceptance: each comment has a one-line summary that matches the code, plus a described `@param` for each parameter.
  - tdd: no — comments only, and lint is the check
- [x] 2.2 Add JSDoc to `src/composables/useSharedItems.js` (3 functions) and `src/composables/useConversations.js` (1). Fill the missing `@param` in `src/composables/useListBehavior.js` (3). Verify: eslint on `src/composables/` shows 0 warnings.
  - tdd: no — comments only, and lint is the check
- [x] 2.3 Fill the missing `@param` tags in `LinkList.vue` (4), `AudioList.vue`, `ConversationPicker.vue`, `FileList.vue`, `GenericList.vue` and `MediaGallery.vue`. Verify: eslint on `src/components/` shows 0 warnings.
  - tdd: no — comments only, and lint is the check
- [x] 2.4 Describe the bare `@param` tags and fill the missing one in `src/api/talk.js`, `src/utils/url.js` and `src/utils/concurrency.js`. Verify: `npx eslint --ext .js,.vue src/` reports 0 problems.
  - tdd: no — comments only, and lint is the check

## 3. Zero-warning gate

- [x] 3.1 Change `lint` in `talk_browser/package.json` to `eslint --ext .js,.vue src/ --max-warnings 0`. Verify: `npm run lint` exits 0 on the clean tree. Then add a temporary warning, for example a function with no JSDoc, and confirm `npm run lint` exits 1. Revert the warning. Acceptance: spec scenario "Lint fails on code with warnings" holds.
  - tdd: yes — the gate is the spec change, and its red is lint passing while a warning exists
  - red: `npm run lint` with `src/utils/__probe.js` (no JSDoc) → `1 problem (0 errors, 1 warning)`, exit 0

## 4. Integration

- [x] 4.1 Run `npm run lint`, `npm test`, `npm run test:coverage` and `npm run build`. Verify: all four exit 0. Acceptance: coverage thresholds still met.
  - tdd: no — integration check over the earlier groups
- [x] 4.2 Run `openspec validate fix-lint-warnings --strict`. Verify: it reports valid.
  - tdd: no — validation of the change artifacts

## Workflow follow-up

- Delete `todo/fix-lint-warnings.md` when the change is archived.
- Open PR, verify CI green on head SHA, archive, verify the applied delta, merge on request.
- Follow-up candidate: lint `tests/` (38 warnings).
