---
slug: upgrade-node-24
title: Build, test and run CI on Node.js 24
created: 2026-11-28
source: user request on 2026-11-28; Node pins checked in source on main at c4b4d5d
---

## Why

The repository pins Node.js 20 everywhere it names a version. Node 20 reached
end of life in April 2026, so CI builds and tests the app on an unsupported
runtime. Node 24 ("Krypton") is an LTS line supported until April 2028, and
local development already runs on it (24.x with npm 11), so CI and local runs
can disagree.

The pins:

- `.github/workflows/ci.yml:22`, `:37` and `:52`: `node-version: 20` for the
  `lint`, `build` and `test-js` jobs
- `.github/workflows/e2e.yml:30`: `node-version: 20`
- `talk_browser/package.json:36-38`: `"engines": { "node": ">=20.0.0", "npm": ">=9.0.0" }`
- `talk_browser/tests/e2e/package.json:13-14`: `"engines": { "node": ">=20.0.0" }`
- `README.md:53`: "Node.js ≥ 20 and npm ≥ 9 on the host"
- `openspec/specs/ci-cd-pipeline/spec.md:67-72`: requirement "Workflows use
  Node.js 20", which says every npm job SHALL use 20.x, consistent with
  `engines`

Nothing ships Node to users: the release zip holds the built `js/` bundle
only. So the risk sits in the toolchain: webpack 5 with
`@nextcloud/webpack-vue-config`, `vue-loader` 15, ESLint with
`@nextcloud/eslint-config`, Vitest 4 with `@vitest/coverage-v8`, `happy-dom`
and Playwright.

## What

- CI: set `node-version: 24` in every `actions/setup-node` step of `ci.yml`
  (3 jobs) and `e2e.yml`. Keep the job names, so the required checks
  (`lint`, `build`, `test-js`, `test-php (8.1)`, `test-php (8.4)`) do not
  change.
- `engines`: raise `node` to `>=24.0.0` in both `package.json` files, and
  `npm` to the version Node 24 bundles (`>=11`). Regenerate both lockfiles
  with npm 11 only if the bump changes them.
- Add a root `.nvmrc` with `24`, and have `setup-node` read it
  (`node-version-file: .nvmrc`), so CI and local runs share one source.
- `README.md:53`: Node.js ≥ 24 and npm ≥ 11.
- Spec: MODIFIED "Workflows use Node.js 20" in `ci-cd-pipeline`, renamed for
  Node.js 24, with its scenario updated.
- Proof: CI green on Node 24, plus local `npm ci && npm test && npm run
  test:coverage && npm run lint && npm run build` in `talk_browser/`. Run the
  Playwright suite once on a project-scoped stack, or through the e2e
  workflow's `workflow_dispatch` once merged. Compare the built `js/` bundle
  with a Node 20 build: it should not change in behaviour.
- Optional clean-up: `talk_browser/tests/js/l10nSync.test.js:16-20` walks
  `src/` by hand because recursive `readdirSync` needs Node ≥ 20.1. With
  `engines` at 24 it could use `readdirSync(dir, { recursive: true })`.

## Open questions

- Node 24 or Node 26? Node 26 became Active LTS in October 2026, and 24 is now
  in maintenance. 24 matches local development today; 26 buys more support
  time. Check the release schedule when the change opens.
- Hard floor (`>=24`), or `>=20` kept for contributors with only CI on 24?
  A hard floor makes `npm ci` warn on older runtimes; it does not fail
  unless `engine-strict` is set.
- One `.nvmrc` for both packages, or a `node-version` in each workflow?
- Bump `actions/checkout`, `actions/setup-node` and
  `actions/upload-artifact` from `@v4` in the same change, or keep this to
  the runtime?
- Does any dev dependency warn or fail on Node 24 (`npm ci` engine warnings,
  deprecated APIs in webpack loaders)? Check before proposing; a failure
  may need a dependency bump in this change.
