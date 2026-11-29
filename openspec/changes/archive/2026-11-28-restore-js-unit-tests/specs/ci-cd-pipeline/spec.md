# Spec Delta

## MODIFIED Requirements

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

### Requirement: Jobs run in the app directory
Every CI step that runs npm, composer or phpunit SHALL run in `talk_browser/`.

#### Scenario: Dependencies install from the app directory
- **WHEN** a job runs `npm ci` or `composer install`
- **THEN** it SHALL read `talk_browser/package.json` or `talk_browser/composer.json`

#### Scenario: Scripts run from the app directory
- **WHEN** a job runs lint, build, `npm run test:coverage` or `vendor/bin/phpunit`
- **THEN** the command SHALL run in `talk_browser/`
