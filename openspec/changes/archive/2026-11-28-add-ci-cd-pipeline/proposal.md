## TL;DR

- One GitHub Actions workflow runs lint, build, JS tests and PHP tests.
- Those checks become required on `main`.
- CI only: no app code changes.

## Why

There is no CI. PR #1 showed zero checks, so it was archived on local
evidence. Vitest and PHPUnit 10.5 now exist to run.

## What Changes

- `.github/workflows/ci.yml` with jobs `lint`, `build`, `test-js` (Node 20)
  and `test-php` (PHP 8.1 and 8.4), in `talk_browser/`, on push to `main`
  and on pull requests.
- Branch protection on `main` requiring those checks.
- Delete `todo/add-ci-test-jobs.md`, folded in here.

## Non-goals

- Release or deploy automation; coverage reports.
- `openspec validate` in CI (existing specs fail `--strict`).
- An app version bump.

## Capabilities

### New Capabilities
- `ci-cd-pipeline`: required CI checks on pushes and pull requests.

## Impact

New `.github/workflows/ci.yml`; a `main` branch-protection setting.
