# Spec Delta

## MODIFIED Requirements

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
