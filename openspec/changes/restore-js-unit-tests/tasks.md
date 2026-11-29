# Tasks

All commands run from `talk_browser/`.

## 1. Coverage tooling

- [x] 1.1 Run `npm install -D @vitest/coverage-v8@4.1.2` (the installed Vitest version). Verify: `talk_browser/package.json` lists it under `devDependencies` and `npm ci` succeeds.
  - tdd: no — dependency only
  - Acceptance: `talk_browser/package-lock.json` resolves `@vitest/coverage-v8` to 4.1.2
- [x] 1.2 Add `"test:coverage": "vitest run --coverage"` to `talk_browser/package.json`, and to `talk_browser/vitest.config.js` a `coverage` block: provider `v8`, `include: ['src/utils/**']`, reporter `text`, `thresholds.branches: 100`. Verify: `npm run test:coverage` fails on the 0% helpers.
  - tdd: yes — the gate must fail before any helper test exists
  - red: `npm run test:coverage` → `ERROR: Coverage for branches (0%) does not meet global threshold (100%)`
  - Acceptance: the report lists exactly `concurrency.js`, `sort.js` and `url.js`

## 2. Helper tests

- [x] 2.1 Write `talk_browser/tests/js/url.test.js`, mocking `getRootUrl` from `@nextcloud/router` with `vi.mock`. Cover every `safeUrl`, `safeWebdavUrl` and `safeFileId` scenario of the `test-infrastructure` spec. Verify: `npx vitest run tests/js/url.test.js` is green.
  - tdd: no — characterises existing behaviour; 1.2 is the red for the gate
  - Acceptance: `javascript:`, `data:`, `vbscript:` and garbage are rejected, `HTTPS://X` is accepted, `%2e%2e` becomes `%252e%252e`, `'12abc'`, `-1`, `1.5` and `' '` give `null`
- [x] 2.2 Write `talk_browser/tests/js/sort.test.js`: all eight key-direction pairs, missing fields as 0 on both sides of a comparison, no `getName`, ties, unknown key, empty sort and list, input not mutated. Verify: `npx vitest run tests/js/sort.test.js` is green.
  - tdd: no — characterises existing behaviour
  - Acceptance: `npm run test:coverage` shows `sort.js` at 100% branches
- [x] 2.3 Write `talk_browser/tests/js/extractUrls.test.js`, mocking `@nextcloud/axios` and `@nextcloud/router`. Cover each trailing `.,;:!?)'`, delimiters `"<>`, deduplication after stripping, and `[]` for text without URLs. Verify: `npx vitest run tests/js/extractUrls.test.js` is green.
  - tdd: no — characterises existing behaviour
  - Acceptance: every `extractUrls` scenario of the `test-infrastructure` spec has a test
- [x] 2.4 Write `talk_browser/tests/js/concurrency.test.js` with hand-settled tasks on `new ConcurrencyLimiter(2)`: peak of 2, FIFO start, rejection and sync throw free the slot, `clear()` drops pending tasks only. Verify: `npx vitest run tests/js/concurrency.test.js` is green.
  - tdd: no — characterises existing behaviour
  - Acceptance: `npm run test:coverage` shows `concurrency.js` at 100% branches

## 3. Dead branch in `safeWebdavUrl`

- [x] 3.1 In `talk_browser/src/utils/url.js`, delete the `startsWith` origin check in `safeWebdavUrl` (always true, see design Decision 4) and say in the doc comment why no segment can leave the root. Verify: `npm run test:coverage` exits 0.
  - tdd: yes — the gate exposed the dead branch
  - red: `npm run test:coverage` → `url.js | 95.83 | 95.83 | 100 | 100 | 55` and `ERROR: Coverage for branches (98.3%) does not meet global threshold (100%)`
  - Bug found by the tests: the "origin drift" guard compared the URL with a prefix built from the same `root`, so it could never fail. Removed; no behaviour change.
  - Acceptance: all three files at 100% branches; `safeWebdavUrl` tests unchanged and green

- [x] 3.2 In `talk_browser/vitest.config.js`, add `functions`, `lines` and `statements` thresholds of 100 next to `branches` (code-review finding). Verify: an untested branchless `src/utils/zzprobe.js` fails `npm run test:coverage`; after deleting it, the run exits 0.
  - tdd: yes — the probe must fail the gate
  - red: with only `branches: 100`, the probe file reports `zzprobe.js | 0 | 100 | 0 | 0` (0 of 0 branches counts as 100%), so the branch gate alone cannot catch it; with all four thresholds → `ERROR: Coverage for lines (98.14%) does not meet global threshold (100%)`, exit 1
  - Acceptance: the probe file is not committed

## 4. CI

- [x] 4.1 In `.github/workflows/ci.yml`, change the `test-js` job's `npm test` step to `npm run test:coverage`; keep the job name. Verify: the `test-js` check passes on the pull request.
  - tdd: no — workflow wiring
  - Acceptance: `grep -n "test:coverage" .github/workflows/ci.yml` prints one line in the `test-js` job

## 5. Verification

- [x] 5.1 Prove the gate bites: mark the `safeUrl` empty-input test `it.skip`, run `npm run test:coverage`, then restore it. Verify: the run exits non-zero.
  - tdd: no — checks the gate, not the code
  - Result: `url.js | 95 | 95.45 | 100 | 100 | 22` and `ERROR: Coverage for branches (98.24%) does not meet global threshold (100%)`, exit 1; restored file identical to the original
  - Acceptance: the skip is not committed
- [x] 5.2 Run `npm ci && npm test && npm run test:coverage && npm run lint && npm run build`. Verify: every command exits 0.
  - tdd: no — full local check
  - Acceptance: `openspec validate restore-js-unit-tests --strict` passes
