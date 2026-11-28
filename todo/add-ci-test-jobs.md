---
slug: add-ci-test-jobs
title: Run the test suites in CI and require them on pull requests
created: 2026-11-28
source: replace-app-icon (PR #1) was archived on local evidence because the repository has no CI
---

## Why

The repository has no CI. PR #1 (`replace-app-icon`) showed 0 check runs and 0
statuses, so "verified green" had nothing to verify and the change was archived
on local evidence instead (`npm test` 10/10, `openspec validate --strict`, a
manual check in the dev Nextcloud). Every later change will hit the same gap.

The open change `add-ci-cd-pipeline` adds lint and build workflows, but its
proposal leaves test jobs for "once test infrastructure exists". It exists now:
Vitest (`talk_browser/tests/js/`, `npm test`) and PHPUnit 10.5
(`talk_browser/tests/php/`, `phpunit.xml`).

## What

- Land `add-ci-cd-pipeline` first (lint + build), or fold this into it if it is
  still unapplied when this starts.
- Add a `test-js` job: Node 20, `npm ci`, `npm test`, working directory
  `talk_browser/`.
- Add a `test-php` job: PHP matching the app's Nextcloud range, `composer
  install`, `vendor/bin/phpunit`, working directory `talk_browser/`.
- Make the lint, build and test checks required on `main` (branch protection),
  so the change flow's verified-green step has named checks to confirm.

## Open questions

- One plan or two: fold the test jobs into `add-ci-cd-pipeline`, or keep them
  as this follow-up change?
- Which PHP version(s) to run, given `<nextcloud min-version="29" max-version="34"/>`?
- Do the PHPUnit tests run without a Nextcloud server (`tests/php/stubs.php`
  suggests yes)?
- Should `openspec validate --specs --strict` run in CI? It fails today on the
  13 pre-existing specs, which lack `## Purpose` / `## Requirements` headers;
  that needs fixing first.
