# Design

## ADR 1: Lint all of `tests/` under the zero-warning gate

### Context

`npm run lint` runs `eslint --ext .js,.vue src/ --max-warnings 0`. `tests/` holds the Vitest suite (`tests/js/`) and the Playwright suite with its seed script (`tests/e2e/`). Linting it with `--ext .js,.mjs` today reports 42 warnings and 20 errors.

### Decision

Lint `src/` and `tests/` with one command: `eslint --ext .js,.mjs,.vue src/ tests/ --max-warnings 0`. `.mjs` is added so that `tests/e2e/seed.mjs` is covered.

### Consequences

Test code meets the same bar as app code, and new warnings in it fail CI. The `lint` job's run time grows by the size of `tests/`, which is small.

### Alternatives

- Lint `tests/js/` only. Rejected: the e2e helpers and seed script are edited code too, and the override in ADR 3 lints them at low cost.
- A separate `lint:tests` script with its own gate. Rejected: two gates for one job add a step to CI and nothing to the check.

## ADR 2: No `require-jsdoc` in test files, full rules in shared helpers

### Context

21 of the 29 `require-jsdoc` warnings are on local factories inside test files, such as `mountPicker()`. They are used only in that file, and the `describe`/`it` names already document intent. Shared helpers (`tests/js/components/mount.js`, `stubs.js`, `tests/e2e/helpers.js`, `global-setup.js`, `seed.mjs`) are imported by many files and act as an API.

### Decision

Add an override for `**/*.test.js` and `**/*.spec.js` that turns off `jsdoc/require-jsdoc`. Every other jsdoc rule stays on, so a JSDoc comment that exists must still be complete and correct. Shared helpers keep the full `@nextcloud` rule set and get hand-written JSDoc, as in `fix-lint-warnings`.

### Consequences

Test files carry no boilerplate comments. The 4 incomplete comments in `LinkList.test.js` and `SettingsPanel.test.js` still have to be fixed.

### Alternatives

- Full rules everywhere. Rejected: about 21 comments that restate a function name add noise and no information.
- `jsdoc` off for all of `tests/`. Rejected: shared helpers would lose their documentation check.

## ADR 3: Resolve `@playwright/test` by name in `tests/e2e/`

### Context

`tests/e2e/` is a separate npm package (`type: module`, own lock file). The `lint` job installs only `talk_browser/` dependencies, so `import/no-unresolved` and `n/no-missing-import` fail on 8 `@playwright/test` imports each. `seed.mjs` is a CLI script with a shebang and `process.exit`, which `n/shebang` and `n/no-process-exit` reject.

### Decision

Add an override for `tests/e2e/**`: ignore `^@playwright/test$` in `import/no-unresolved`, and allow `@playwright/test` in `n/no-missing-import`. Add an override for `tests/e2e/seed.mjs` that turns off `n/shebang` and `n/no-process-exit`.

### Consequences

Every other rule still applies to e2e code, and other unresolved imports still fail. A wrong import path from `@playwright/test` is not caught by lint, but the e2e run catches it.

### Alternatives

- Install the e2e dependencies in the `lint` job. Rejected: it adds a second `npm ci` to each lint run to check one module name.
- Exclude `tests/e2e/` from lint. Rejected: see ADR 1.
