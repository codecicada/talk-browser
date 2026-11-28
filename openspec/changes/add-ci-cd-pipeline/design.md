## Context

The app lives in `talk_browser/` of `codecicada/talk-browser`, a public
GitHub repository with no CI. It has `lint` and `build` npm scripts, Vitest
(`npm test`, `tests/js/`) and PHPUnit 10.5 (`phpunit.xml`, `tests/php/`).
The PHPUnit bootstrap loads `tests/php/stubs.php`, which stubs the `OCP`
classes the controllers use, so no Nextcloud server is needed. There is no
`composer.lock`. `appinfo/info.xml` requires PHP 8.1 or newer and Nextcloud
29 to 34; `package.json` requires Node 20 or newer.

The OpenSpec change flow's "verified green" step needs named checks on the
pull request's head SHA. Without CI it has nothing to verify.

## Decision

1. **One workflow file**, `.github/workflows/ci.yml`, with four jobs:
   `lint`, `build`, `test-js`, `test-php`. Each job is a separate check.
2. **Triggers**: `push` to `main` and `pull_request` targeting `main`. Every
   job runs on both events, so a push and a pull request report the same
   checks.
3. **Node 20** via `actions/setup-node@v4` with npm caching, for every job
   that runs npm. Install with `npm ci` from `package-lock.json`.
4. **PHP matrix 8.1 and 8.4** via `shivammathur/setup-php@v2`, `fail-fast:
   false`. 8.1 is the app's floor; 8.4 is the newest PHPUnit 10.5 supports.
   Check names: `test-php (8.1)`, `test-php (8.4)`.
5. **`composer install` without a lock file**: it resolves `phpunit/phpunit
   ^10.5` on each run. Committing a lock is left for later.
6. **`defaults.run.working-directory: talk_browser`** on every job.
7. **No `needs:` between jobs**: all run in parallel and report on their own.
8. **Branch protection is a repository setting**, applied by a human with
   `gh api` once the checks have reported at least once. It requires the five
   check names in Decision 1 and 4.
9. **No app version bump**: `.github/` is not in the release archive, so the
   shipped app does not change.
10. **ESLint uses the Vue 2 preset.** `.eslintrc.js` extended
    `@nextcloud/eslint-config/vue3` while the app uses Vue 2; lint was never
    run and failed with 380 errors, some of them Vue 3 advice that breaks Vue 2
    (`destroyed` to `unmounted`). Switch to `extends: ['@nextcloud']`, apply
    `eslint --fix` in a formatting-only commit, and fix the remaining errors
    by hand.

## Consequences

- Every pull request shows five checks, which `/verify-green` can confirm
  by name.
- PHPUnit may move to a new 10.5.x patch between runs, since there is no lock.
- Making `lint` pass touches 17 files in `talk_browser/src/`, almost all
  template whitespace. The formatting lands in its own commit so the
  behavior changes stay reviewable.
- Renaming a job or matrix entry later breaks the branch-protection contexts
  until they are updated.
- The repository is public, so Actions minutes are free.

## Alternatives

- **Separate workflow files per job**: rejected; duplicates triggers for no
  benefit at this size.
- **Build on pull requests only**: rejected; checks on `main` would then
  differ from checks on pull requests, and the cost saving is nil on a public
  repository.
- **PHP 8.1 only**: rejected; nothing would catch breakage on newer PHP.
- **Full matrix 8.1 to 8.4**: rejected; four checks for stubbed unit tests
  adds time with little coverage.
- **Run PHPUnit inside a Nextcloud server container**: rejected; the stubs
  make it unnecessary.
- **`openspec validate --specs --strict` as a check**: deferred; the existing
  specs fail it today.
