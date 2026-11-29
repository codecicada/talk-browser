# Tasks

Paths are relative to the repository root. Baseline on `main` at `fd7c3b6`: four `node-version: 20` lines and ten `@v4` action references in `.github/workflows/`; CI run 46277377562 carries the Node.js 20 deprecation annotation.

## 1. Version source

- [ ] 1.1 Add `.nvmrc` at the repository root containing `24`. Verify: `cat .nvmrc` prints `24`; `nvm use` in `talk_browser/` selects a 24.x runtime. Acceptance: the file holds the major version only.
  - tdd: no — new config file; no behaviour to test before it exists
- [ ] 1.2 In `.github/workflows/ci.yml` (jobs `lint`, `build`, `test-js`) and `.github/workflows/e2e.yml` (job `smoke`), replace `node-version: 20` with `node-version-file: .nvmrc`. Verify: `grep -n 'node-version:' .github/workflows/*.yml` prints nothing; `grep -c 'node-version-file: .nvmrc' .github/workflows/*.yml` totals 4. Acceptance: job names unchanged, so the required checks are the same.
  - tdd: yes — spec scenario "One version source"; red is the grep finding inline versions
- [ ] 1.3 Raise `engines` in `talk_browser/package.json` to `"node": ">=24.0.0", "npm": ">=11.0.0"` and in `talk_browser/tests/e2e/package.json` to `"node": ">=24.0.0"`. Verify: `grep -A3 '"engines"'` on both files shows the new ranges. Acceptance: no other field changes.
  - tdd: no — metadata only; the install in 1.4 and 4.1 checks it
- [ ] 1.4 Regenerate both lockfiles: `npm install --package-lock-only` in `talk_browser/` and in `talk_browser/tests/e2e/`, on npm 11. Verify: `git diff --stat` touches only the two `package-lock.json` files beyond 1.3; `git diff` on them changes `packages[""].engines` and nothing that resolves a different dependency version. Acceptance: no dependency version changes.
  - tdd: no — generated files; the diff is the check

## 2. Actions

- [ ] 2.1 In both workflows, change `actions/checkout@v4`, `actions/setup-node@v4` and `actions/upload-artifact@v4` to `@v7`. Verify: `grep -rn '@v4' .github/workflows/` prints nothing. Acceptance: no other `with:` input changes.
  - tdd: yes — spec scenario "No runtime deprecation warning"; red is the annotation on run 46277377562

## 3. Docs

- [ ] 3.1 In `README.md` under Development > Requirements, change "Node.js ≥ 20 and npm ≥ 9" to "Node.js ≥ 24 and npm ≥ 11". Verify: `grep -n 'Node.js ≥' README.md` shows 24 and 11. Acceptance: no other README line names a Node version.
  - tdd: no — docs only

## 4. Verification

- [ ] 4.1 On Node 24 in `talk_browser/`: `npm ci && npm test && npm run test:coverage && npm run lint && npm run build`. Verify: every command exits 0; `npm ci` shows only the four known `@nextcloud` `EBADENGINE` warnings. Acceptance: 241 tests pass, coverage gate met.
  - tdd: no — integration check over groups 1-3
- [ ] 4.2 Build `js/` from the same commit on Node 20.20.2 and on Node 24, then `diff -r` the two outputs. Verify: identical, or every difference explained as non-behavioural. Acceptance: the result is recorded here.
  - tdd: no — comparison, not a behaviour change
- [ ] 4.3 `openspec validate upgrade-node-24 --strict`. Verify: valid.
  - tdd: no — validation of the change artifacts
- [ ] 4.4 After the PR is open, run `gh workflow run e2e.yml --ref <branch>` and wait for it. Verify: the `smoke` job passes on Node 24. Acceptance: run URL recorded here.
  - tdd: no — end-to-end check on the CI runner

## Workflow follow-up

- Open PR; verify CI green on the head SHA with no Node.js deprecation annotation on any job; archive; verify the applied delta; merge on request.
