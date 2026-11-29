# ci-cd-pipeline Specification

## Purpose

Run lint, the production build, and the JavaScript and PHP test suites on
every push to `main` and every pull request, as named GitHub Actions checks
that `main` requires before a pull request can merge.

## Requirements

### Requirement: Lint runs on push and pull request
The CI pipeline SHALL run `npm run lint` on every push to `main` and every pull request targeting `main`, and SHALL fail on any ESLint error.

#### Scenario: Lint passes on clean code
- **WHEN** a pull request contains no ESLint errors
- **THEN** the `lint` check SHALL pass

#### Scenario: Lint fails on code with errors
- **WHEN** a pull request contains an ESLint error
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

### Requirement: Workflows use Node.js 20
Every CI job that runs npm SHALL use Node.js 20.x, consistent with the `engines` field in `talk_browser/package.json`.

#### Scenario: Node.js version
- **WHEN** a job runs `npm ci`
- **THEN** the Node.js runtime SHALL be 20.x

### Requirement: Jobs run in the app directory
Every CI step that runs npm, composer or phpunit SHALL run in `talk_browser/`.

#### Scenario: Dependencies install from the app directory
- **WHEN** a job runs `npm ci` or `composer install`
- **THEN** it SHALL read `talk_browser/package.json` or `talk_browser/composer.json`

#### Scenario: Scripts run from the app directory
- **WHEN** a job runs lint, build, `npm run test:coverage` or `vendor/bin/phpunit`
- **THEN** the command SHALL run in `talk_browser/`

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
