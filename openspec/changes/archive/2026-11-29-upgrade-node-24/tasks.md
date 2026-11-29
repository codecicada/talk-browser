# Tasks

Paths are relative to the repository root. Baseline on `main` at `fd7c3b6`: four `node-version: 20` lines and ten `@v4` action references in `.github/workflows/`; CI run 46277377562 carries the Node.js 20 deprecation annotation.

## 1. Version source

- [x] 1.1 Add `.nvmrc` at the repository root containing `24`. Verify: `cat .nvmrc` prints `24`; `nvm use` in `talk_browser/` selects a 24.x runtime. Acceptance: the file holds the major version only.
  - tdd: no — new config file; no behaviour to test before it exists
- [x] 1.2 In `.github/workflows/ci.yml` (jobs `lint`, `build`, `test-js`) and `.github/workflows/e2e.yml` (job `smoke`), replace `node-version: 20` with `node-version-file: .nvmrc`. Verify: `grep -n 'node-version:' .github/workflows/*.yml` prints nothing; `grep -c 'node-version-file: .nvmrc' .github/workflows/*.yml` totals 4. Acceptance: job names unchanged, so the required checks are the same.
  - tdd: yes — spec scenario "One version source"; red is the grep finding inline versions
  - red: `grep -n 'node-version:' .github/workflows/*.yml` → `ci.yml:22:          node-version: 20` (4 hits); after: no hits, `node-version-file: .nvmrc` ×4; `nvm use` in `talk_browser/` → `Now using node v24.22.3 (npm v11.19.1)`
- [x] 1.3 Raise `engines` in `talk_browser/package.json` to `"node": ">=24.0.0", "npm": ">=11.0.0"` and in `talk_browser/tests/e2e/package.json` to `"node": ">=24.0.0"`. Verify: `grep -A3 '"engines"'` on both files shows the new ranges. Acceptance: no other field changes.
  - tdd: no — metadata only; the install in 1.4 and 4.1 checks it
- [x] 1.4 Regenerate both lockfiles: `npm install --package-lock-only` in `talk_browser/` and in `talk_browser/tests/e2e/`, on npm 11. Verify: `git diff --stat` touches only the two `package-lock.json` files beyond 1.3; `git diff` on them changes `packages[""].engines` and nothing that resolves a different dependency version. Acceptance: no dependency version changes.
  - tdd: no — generated files; the diff is the check
  - result: both lockfiles change only `packages[""].engines` (app: 4 lines, e2e: 2 lines); `npm install --package-lock-only` reports 0 vulnerabilities

## 2. Actions

- [x] 2.1 In both workflows, change `actions/checkout@v4`, `actions/setup-node@v4` and `actions/upload-artifact@v4` to `@v7`. Verify: `grep -rn '@v4' .github/workflows/` prints nothing. Acceptance: no other `with:` input changes.
  - tdd: yes — spec scenario "No runtime deprecation warning"; red is the annotation on run 46277377562
  - red: run 46277377562 on `main` → `warning: Node.js 20 is deprecated. The following actions target Node.js 20 but are being forced to run on Node.js 24: actions/checkout@v4, actions/setup-node@v4`; `grep -rn '@v4' .github/workflows/` → 10 hits before, none after. The annotation check on this branch runs in the workflow follow-up

## 3. Docs

- [x] 3.1 In `README.md` under Development > Requirements, change "Node.js ≥ 20 and npm ≥ 9" to "Node.js ≥ 24 and npm ≥ 11". Verify: `grep -n 'Node.js ≥' README.md` shows 24 and 11. Acceptance: no other README line names a Node version.
  - tdd: no — docs only

## 4. Verification

- [x] 4.1 On Node 24 in `talk_browser/`: `npm ci && npm test && npm run test:coverage && npm run lint && npm run build`. Verify: every command exits 0; `npm ci` shows only the four known `@nextcloud` `EBADENGINE` warnings. Acceptance: 241 tests pass, coverage gate met.
  - tdd: no — integration check over groups 1-3
  - result: Node v24.22.3 / npm 11.19.1 via `nvm use`. `npm ci` exit 0, only the four `@nextcloud` `EBADENGINE` warnings; `npm test` exit 0 (21 files, 241 tests); `npm run test:coverage` exit 0, 100% on all metrics; `npm run lint` exit 0; `npm run build` exit 0 (same 2 asset-size warnings as `main`)
- [x] 4.2 Build `js/` from the same commit on Node 20.20.2 and on Node 24, then `diff -r` the two outputs. Verify: identical, or every difference explained as non-behavioural. Acceptance: the result is recorded here.
  - tdd: no — comparison, not a behaviour change
  - result: one copy of `talk_browser/`, `npm ci && npm run build` on 20.20.2, then again on 24.22.3 → `diff -rq` reports the 7 files under `js/` identical, source maps included
- [x] 4.3 `openspec validate upgrade-node-24 --strict`. Verify: valid.
  - tdd: no — validation of the change artifacts
  - result: `Change 'upgrade-node-24' is valid`
- [x] 4.4 After the PR is open, run `gh workflow run e2e.yml --ref <branch>` and wait for it. Verify: the `smoke` job passes on Node 24. Acceptance: run URL recorded here.
  - tdd: no — end-to-end check on the CI runner
  - result: https://github.com/codecicada/talk-browser/actions/runs/46279527583 on `b65a017` → `smoke=success`, `7 passed (26.0s)`; setup-node log `Resolved .nvmrc as 24`, `node: v24.22.3`; the job carries no annotations

## Workflow follow-up

- Open PR; verify CI green on the head SHA with no Node.js deprecation annotation on any job; archive; verify the applied delta; merge on request.
