# ci-cd-pipeline Specification

## Purpose

Run lint, the production build, and the JavaScript and PHP test suites on
every push to `main` and every pull request, as named GitHub Actions checks
that `main` requires before a pull request can merge.

## Requirements

### Requirement: Lint runs on push and pull request
The CI pipeline SHALL run `npm run lint` on every push to `main` and every pull request targeting `main`. The lint SHALL cover the app source in `talk_browser/src/` and the test code in `talk_browser/tests/`, and SHALL fail on any ESLint error or warning in either.

#### Scenario: Lint passes on clean code
- **WHEN** a pull request contains no ESLint errors and no ESLint warnings
- **THEN** the `lint` check SHALL pass

#### Scenario: Lint fails on code with errors
- **WHEN** a pull request contains an ESLint error
- **THEN** the `lint` check SHALL fail

#### Scenario: Lint fails on code with warnings
- **WHEN** a pull request contains an ESLint warning and no ESLint errors
- **THEN** the `lint` check SHALL fail

#### Scenario: Lint fails on a warning in test code
- **WHEN** a pull request adds an ESLint warning to a file under `talk_browser/tests/` and changes nothing under `talk_browser/src/`
- **THEN** the `lint` check SHALL fail

#### Scenario: Lint runs on push to main
- **WHEN** a commit is pushed to `main`
- **THEN** the `lint` job SHALL run and report its status

### Requirement: Build runs on push and pull request
The CI pipeline SHALL run `npm run build` on every push to `main` and every pull request targeting `main`, and SHALL fail if the webpack production build fails.

#### Scenario: Build succeeds with valid code
- **WHEN** a pull request compiles successfully
- **THEN** the `build` check SHALL pass

#### Scenario: Build fails with invalid code
- **WHEN** a pull request causes a webpack build error
- **THEN** the `build` check SHALL fail

### Requirement: JavaScript tests run on push and pull request
The CI pipeline SHALL run `npm run test:coverage` (Vitest with the helper branch-coverage gate) on every push to `main` and every pull request targeting `main`, and SHALL fail if any test fails or the coverage gate is missed.

#### Scenario: JS tests pass
- **WHEN** a pull request leaves every Vitest test passing and the coverage gate met
- **THEN** the `test-js` check SHALL pass

#### Scenario: JS test fails
- **WHEN** a pull request makes a Vitest test fail
- **THEN** the `test-js` check SHALL fail

#### Scenario: Coverage gate missed
- **WHEN** a pull request leaves a branch in `talk_browser/src/utils/**` untested
- **THEN** the `test-js` check SHALL fail

### Requirement: PHP tests run without a Nextcloud server
The CI pipeline SHALL run `vendor/bin/phpunit` after `composer install` on PHP 8.1 and PHP 8.4, on every push to `main` and every pull request targeting `main`, using the stubs in `tests/php/stubs.php` and no Nextcloud server.

#### Scenario: PHP tests pass on both versions
- **WHEN** a pull request leaves every PHPUnit test passing
- **THEN** the `test-php (8.1)` and `test-php (8.4)` checks SHALL both pass

#### Scenario: PHP test fails
- **WHEN** a pull request makes a PHPUnit test fail
- **THEN** each `test-php` check whose PHP version fails SHALL fail

#### Scenario: No Nextcloud server needed
- **WHEN** the `test-php` job runs
- **THEN** it SHALL NOT install or start a Nextcloud server

### Requirement: Workflows use the Node.js version in .nvmrc
Every CI job that runs npm SHALL use the Node.js version named in the root `.nvmrc`. That version SHALL be 24, consistent with the `engines` field in `talk_browser/package.json`.

#### Scenario: Node.js version
- **WHEN** a job runs `npm ci`
- **THEN** the Node.js runtime SHALL be 24.x

#### Scenario: One version source
- **GIVEN** the root `.nvmrc` names a Node.js version
- **WHEN** any workflow sets up Node.js
- **THEN** it SHALL read that version from `.nvmrc`, not from a version written in the workflow

### Requirement: Jobs run in the app directory
Every CI step that runs npm, composer or phpunit SHALL run in `talk_browser/`, except the `e2e` workflow's Playwright steps, which SHALL run in `talk_browser/tests/e2e/`.

#### Scenario: Dependencies install from the app directory
- **WHEN** a job runs `npm ci` or `composer install` for the app
- **THEN** it SHALL read `talk_browser/package.json` or `talk_browser/composer.json`

#### Scenario: Scripts run from the app directory
- **WHEN** a job runs lint, build, `npm run test:coverage` or `vendor/bin/phpunit`
- **THEN** the command SHALL run in `talk_browser/`

#### Scenario: End-to-end dependencies stay separate
- **WHEN** the `e2e` workflow installs Playwright, seeds or runs the smoke tests
- **THEN** it SHALL read `talk_browser/tests/e2e/package.json` and run in `talk_browser/tests/e2e/`

### Requirement: Jobs run independently
The `lint`, `build`, `test-js` and `test-php` jobs SHALL NOT depend on each other, and a failure in one SHALL NOT stop another from running. The PHP matrix SHALL NOT fail fast.

#### Scenario: Other jobs run when lint fails
- **WHEN** the `lint` job fails
- **THEN** `build`, `test-js` and `test-php` SHALL still run and report their own status

#### Scenario: Both PHP versions report
- **WHEN** `test-php (8.1)` fails
- **THEN** `test-php (8.4)` SHALL still run to completion

### Requirement: CI checks are required on main
The `main` branch SHALL require the `lint`, `build`, `test-js`, `test-php (8.1)` and `test-php (8.4)` checks to pass before a pull request merges.

#### Scenario: Failing check blocks merge
- **WHEN** a pull request targeting `main` has a failing or missing required check
- **THEN** GitHub SHALL NOT allow it to merge

#### Scenario: Protection is inspectable
- **WHEN** `gh api repos/codecicada/talk-browser/branches/main/protection/required_status_checks` is queried
- **THEN** its contexts SHALL list the five check names above

### Requirement: Vue components have component tests
The JavaScript test suite SHALL mount the Vue components whose behaviour a main spec or a URL guard describes, in a DOM environment, without a running Nextcloud. Non-component tests SHALL keep the `node` environment.

#### Scenario: Component behaviour is pinned
- **GIVEN** `ErrorBoundary`, `LinkList`, `ConversationPicker`, `MediaGallery`, `FileList`, `OverviewPanel` and `SettingsPanel`
- **WHEN** `npm test` runs
- **THEN** each component is mounted by at least one test that checks its main behaviour

#### Scenario: A component regression fails the suite
- **GIVEN** a change that breaks a tested behaviour, such as the ErrorBoundary fallback or the "Go to message" URL
- **WHEN** `npm test` runs
- **THEN** a component test fails and so does the `test-js` check

#### Scenario: Existing tests keep their environment
- **GIVEN** a test file without an environment comment
- **WHEN** `npm test` runs
- **THEN** it runs in the `node` environment

### Requirement: Scheduled end-to-end smoke workflow
A separate `e2e` workflow SHALL run the Playwright smoke tests against the docker-compose Nextcloud stack, on `workflow_dispatch` and on a nightly schedule, and SHALL NOT run on pull requests. It SHALL build the app, boot the stack, run first-boot setup and the seed, run the tests, upload the Playwright report and traces when tests fail, and always tear the stack down.

#### Scenario: Nightly run passes
- **GIVEN** `main` builds and the stack boots
- **WHEN** the nightly schedule fires
- **THEN** the `e2e` workflow SHALL run the smoke flows and pass

#### Scenario: A flow fails
- **GIVEN** a smoke flow fails
- **WHEN** the workflow finishes
- **THEN** the run SHALL fail, the Playwright report SHALL be uploaded as an artifact, and the stack SHALL be torn down

#### Scenario: Pull requests are unaffected
- **WHEN** a pull request is opened against `main`
- **THEN** the `e2e` workflow SHALL NOT run, and the required checks SHALL stay `lint`, `build`, `test-js`, `test-php (8.1)` and `test-php (8.4)`

### Requirement: Actions run on a supported Node.js runtime
Every action a workflow uses SHALL target a Node.js runtime that GitHub Actions has not deprecated.

#### Scenario: No runtime deprecation warning
- **WHEN** a CI or E2E workflow run completes
- **THEN** none of its jobs SHALL carry a Node.js deprecation annotation

### Requirement: Build checks store metadata and archives
After the production build, the `build` job SHALL validate `talk_browser/appinfo/info.xml` against the App Store schema, build both release archives, and fail unless each holds one top-level `talk_browser/` folder with `appinfo/info.xml`, the two list the same files, and the tarball is at most 20 MB. The required check names SHALL stay the same.

#### Scenario: Valid metadata and archives
- **WHEN** a pull request leaves `info.xml` schema-valid and the archives well-formed
- **THEN** the `build` check passes

#### Scenario: Invalid metadata
- **WHEN** a pull request puts an `info.xml` element out of schema order
- **THEN** the `build` check fails

#### Scenario: Required checks unchanged
- **WHEN** a pull request is opened against `main`
- **THEN** the required checks stay `lint`, `build`, `test-js`, `test-php (8.1)` and `test-php (8.4)`
