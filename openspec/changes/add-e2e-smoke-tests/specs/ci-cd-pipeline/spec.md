# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Jobs run in the app directory
Every CI step that runs npm, composer or phpunit SHALL run in `talk_browser/`, except the `e2e` workflow's Playwright steps, which SHALL run in `talk_browser/tests/e2e/`.

#### Scenario: Dependencies install from the app directory
- **WHEN** a job runs `npm ci` or `composer install` for the app
- **THEN** it SHALL read `talk_browser/package.json` or `talk_browser/composer.json`

#### Scenario: Scripts run from the app directory
- **WHEN** a job runs lint, build, `npm test` or `vendor/bin/phpunit`
- **THEN** the command SHALL run in `talk_browser/`

#### Scenario: End-to-end dependencies stay separate
- **WHEN** the `e2e` workflow installs Playwright, seeds or runs the smoke tests
- **THEN** it SHALL read `talk_browser/tests/e2e/package.json` and run in `talk_browser/tests/e2e/`
