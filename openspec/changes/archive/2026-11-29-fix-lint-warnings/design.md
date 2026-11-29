# Design

## Context

`talk_browser/.eslintrc.js` extends `@nextcloud` and adds no rules of its own. On `main` at `3074c35`, `npm run lint` reports 0 errors and 55 warnings across 15 files: 48 jsdoc and 7 vue style. CI's `lint` job runs `npm run lint` from `talk_browser/`. `no-console` warns only under `NODE_ENV=production`, and a production-env run adds no warnings. Motivation: see proposal.md, Why.

## Decision 1: gate in the npm script, not the workflow

Append `--max-warnings 0` to the `lint` script in `talk_browser/package.json`.

**Consequences:** local `npm run lint` and CI apply the same gate, and `.github/workflows/ci.yml` stays unchanged. Any future warning blocks a merge until it is fixed or disabled inline with a stated reason.

**Alternatives:** a flag in `ci.yml` only. Rejected because local runs would pass where CI fails. A report-only count was also rejected: the count would grow again, which is the problem being fixed.

## Decision 2: keep the `@nextcloud` `@return` preference

Let `lint:fix` rename the 13 `@returns` tags and the 2 `{Object}` types.

**Consequences:** the config stays identical to upstream, and the renames are automatic. Code using `@returns` stays a warning in future, which the gate now catches.

**Alternatives:** override `jsdoc/check-tag-names` to accept `@returns`. Rejected: 10 tags already use `@return`, so neither form is the majority, and a local override drifts from the shared config.

## Decision 3: hand-write JSDoc instead of keeping `--fix` stubs

`--fix` inserts empty stubs, and those raise `require-param-description` instead. Each flagged function gets a one-line summary and described `@param` tags that match the code.

**Consequences:** around 35 short comments in total, with no code changes.

**Alternatives:** disable `require-jsdoc` and `require-param` locally. Rejected because it drifts from `@nextcloud` and hides the gaps instead of filling them.

## Decision 4: `src/` only

`tests/` is not linted today and has 38 warnings. Adding it doubles the JSDoc work for code that never ships, so it is left for a follow-up change.
