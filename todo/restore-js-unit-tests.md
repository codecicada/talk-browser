---
slug: restore-js-unit-tests
title: Restore the JS unit tests the test-infrastructure change promised
created: 2026-11-28
source: testing-strategy review on 2026-11-28; step 1 of its plan (steps 2-3 shipped as block-ssrf-via-redirects, #10)
---

## Why

The archived change `2026-04-06-add-test-infrastructure` requires unit tests
for `safeUrl`, `safeWebdavUrl`, `safeFileId`, `sortItems` and `extractUrls`,
and its tasks are marked done. Commit `8af8d55` says it adds "45 JS tests",
but no JS test file was ever committed. `talk_browser/tests/js/` holds only
repository checks (icon, licence, release version), so no test touches `src/`.
These helpers guard every `href`, `window.open` and WebDAV URL built from
Talk API data or message text.

The change's `test-infrastructure` spec was never synced into
`openspec/specs/` either, so nothing on `main` records the requirement.

## What

- `talk_browser/tests/js/url.test.js`:
  - `safeUrl` rejects `javascript:`, `data:`, `vbscript:` and garbage, and
    accepts `HTTPS://X`.
  - `safeWebdavUrl` rejects `.` and `..` segments, encodes each segment and
    keeps `/`, and leaves `%2e%2e` encoded. Mock `getRootUrl` from
    `@nextcloud/router`.
  - `safeFileId` accepts `'12'` and rejects `'12abc'`, `-1`, `1.5`, `' '`.
- `talk_browser/tests/js/sort.test.js`: every key and direction of
  `sortItems`, with missing fields counting as 0 and the input array left
  unchanged.
- `talk_browser/tests/js/extractUrls.test.js`: trailing `.,;:!?)'">` stripped,
  duplicates removed, no URLs giving `[]`. `src/api/talk.js` imports
  `@nextcloud/axios` and `@nextcloud/router`, so mock both.
- `talk_browser/tests/js/concurrency.test.js`: with `ConcurrencyLimiter(2)`,
  never more than 2 tasks run at once, tasks start in FIFO order, a rejected
  task frees its slot, and `clear()` drops pending tasks but not running ones.
- Target: 100% branch coverage of `src/utils/*.js` and `extractUrls`.

## Open questions

- Restore the `test-infrastructure` capability into `openspec/specs/` (an
  ADDED delta), or treat this as `skip_specs: true` test-only work?
- Add `@vitest/coverage-v8` and enforce the branch target in CI, or measure
  it locally only?
- `ConcurrencyLimiter` is not in the archived spec. Add a requirement for it,
  or test it without one?
