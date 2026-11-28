## 1. Workflow

- [x] 1.1 Create `.github/workflows/ci.yml` with `name: CI`, triggers `push` (branches `main`) and `pull_request` (branches `main`), and the `lint` job: `ubuntu-latest`, `defaults.run.working-directory: talk_browser`, `actions/checkout@v4`, `actions/setup-node@v4` (Node 20, npm cache keyed on `talk_browser/package-lock.json`), `npm ci`, `npm run lint`.
  - tdd: no — workflow configuration; no unit test can fail first
  - verify: `actionlint .github/workflows/ci.yml` prints nothing
  - accept: `lint` job exists, no `needs:`, no `if:`
- [x] 1.2 Add the `build` job to `.github/workflows/ci.yml`: same setup as `lint`, last step `npm run build`.
  - tdd: no — workflow configuration
  - verify: `actionlint .github/workflows/ci.yml` prints nothing
  - accept: `build` runs on both events, no `needs:`
- [x] 1.3 Add the `test-js` job to `.github/workflows/ci.yml`: same setup as `lint`, last step `npm test`.
  - tdd: no — workflow configuration
  - verify: `actionlint .github/workflows/ci.yml` prints nothing
  - accept: `test-js` runs on both events, no `needs:`
- [x] 1.4 Add the `test-php` job to `.github/workflows/ci.yml`: `strategy.fail-fast: false`, `matrix.php: ['8.1', '8.4']`, `name: test-php (${{ matrix.php }})`, `shivammathur/setup-php@v2` with `php-version: ${{ matrix.php }}` and `tools: composer`, then `composer install --no-interaction --no-progress`, then `vendor/bin/phpunit`.
  - tdd: no — workflow configuration
  - verify: `actionlint .github/workflows/ci.yml` prints nothing
  - accept: two matrix entries, no Nextcloud server step, no `needs:`

## 2. Local verification

- [x] 2.1 In `talk_browser/`, run `npm ci && npm run lint && npm run build && npm test`.
  - tdd: no — runs existing commands
  - verify: each command exits 0
  - accept: if `npm run lint` fails, fix the reported errors in `talk_browser/src/` until it passes
- [x] 2.2 In `talk_browser/.eslintrc.js`, change `extends` from `'@nextcloud/eslint-config/vue3'` to `'@nextcloud'` (the app uses Vue 2).
  - tdd: no — lint configuration
  - red: `npm run lint` → 380 errors under the `vue3` preset
  - verify: `npx eslint --print-config src/main.js | grep -c vue3` prints `0`
  - accept: no `vue/no-deprecated-destroyed-lifecycle` errors remain
- [x] 2.3 Run `npx eslint --ext .js,.vue src/ --fix --quiet` (errors only) in `talk_browser/` and commit only its output.
  - tdd: no — mechanical whitespace fixes
  - verify: `git diff --stat` touches only `talk_browser/src/`; `npm run build && npm test` pass
  - accept: the commit contains no hand edits
- [x] 2.4 Fix the remaining errors by hand: `no-new` in `src/main.js`, `vue/no-reserved-keys` for `_observer`/`_limiter`/`_destroyed` in `src/components/LinkList.vue` (move them out of `data()` into `created()`: Vue 2 never proxies `_` keys), `n/no-extraneous-import` for `@nextcloud/auth` (declare it in `package.json`).
  - tdd: no — lint fixes with no behavior change; `npm test` guards regressions
  - verify: `npm run lint` exits 0; `npm run build && npm test` pass
  - accept: lint exits 0 with no errors; uses of the three properties are unchanged

## 3. CI verification

- [ ] 3.1 Push the branch and open a pull request against `main`.
  - tdd: no — CI run
  - verify: `gh pr checks` lists `lint`, `build`, `test-js`, `test-php (8.1)`, `test-php (8.4)`
  - accept: all five checks report `pass` on the pull request's head SHA, by name

## 4. Cleanup

- [x] 4.1 Delete `todo/add-ci-test-jobs.md`: its work is folded into this change, and `/archive-on-green` only finds a plan named after the change slug.
  - tdd: no — file deletion
  - verify: `test ! -e todo/add-ci-test-jobs.md`
  - accept: no other file references `todo/add-ci-test-jobs.md`

## 5. Branch protection

- [ ] 5.1 After 3.1 is green, ask the human, then require the five checks on `main` with `gh api -X PUT repos/codecicada/talk_browser/branches/main/protection` (contexts `lint`, `build`, `test-js`, `test-php (8.1)`, `test-php (8.4)`; `strict: true`).
  - tdd: no — repository setting
  - verify: `gh api repos/codecicada/talk_browser/branches/main/protection/required_status_checks --jq '.contexts'` lists the five names
  - accept: the human confirmed before the call ran
