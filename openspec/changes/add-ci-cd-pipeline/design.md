## Context

The Talk Browser Nextcloud app lives in the `talk_browser/` subdirectory of the repository at `github.com/codecicada/talk_browser`. It uses a standard Nextcloud frontend stack: Vue 2, webpack via `@nextcloud/webpack-vue-config`, and ESLint via `@nextcloud/eslint-config`. The project has `lint` and `build` npm scripts defined but no automated CI to run them. All quality checks are currently manual.

GitHub Actions is the natural CI platform since the repo is hosted on GitHub. The npm project requires Node.js >= 20.

## Goals / Non-Goals

**Goals:**
- Automatically run ESLint on every push and pull request to catch code quality issues early
- Automatically verify the webpack production build succeeds on every pull request
- Provide clear pass/fail status checks on PRs so reviewers can trust the code compiles and passes lint
- Keep workflow configuration simple and maintainable

**Non-Goals:**
- Automated testing (deferred to `add-test-infrastructure` change)
- Deployment or release automation
- Code coverage reporting
- Caching optimizations beyond npm's built-in cache
- Support for CI platforms other than GitHub Actions

## Decisions

### Single workflow file vs. separate files
**Decision**: Use a single workflow file (`.github/workflows/ci.yml`) with two jobs: `lint` and `build`.

**Rationale**: A single file is easier to maintain for a small project. Both jobs share the same setup steps (checkout, Node.js, npm install). Separate jobs within one workflow still run in parallel and produce independent status checks. If the project grows significantly, splitting into separate files is straightforward.

**Alternative considered**: Two separate workflow files (`lint.yml`, `build.yml`). Rejected because it duplicates trigger configuration and increases maintenance surface for minimal benefit.

### Node.js version strategy
**Decision**: Use Node.js 20 via `actions/setup-node@v4` with npm caching enabled.

**Rationale**: The project's `engines` field requires `node >= 20`. Using a single pinned major version keeps CI predictable. The `setup-node` action's built-in npm caching reduces install times without additional configuration.

### Working directory handling
**Decision**: Set `working-directory: talk_browser/` on each job's `defaults.run` block.

**Rationale**: The npm project is in a subdirectory, not the repo root. Setting the default working directory at the job level avoids repeating `cd talk_browser` in every step.

### Trigger configuration
**Decision**: Trigger on `push` to `main`/`master` and on `pull_request` targeting those branches. The lint job runs on both events; the build job runs only on `pull_request`.

**Rationale**: Lint on push to main catches issues merged without PR. Build verification is most valuable on PRs (to gate merges) and is expensive enough to skip on direct pushes to main where the code is already merged.

## Risks / Trade-offs

- **[Risk] CI minutes consumption** → GitHub provides 2,000 free minutes/month for private repos. The lint and build jobs are lightweight (< 2 min each). Monitor usage if PR volume increases significantly.
- **[Risk] ESLint config mismatch with `@nextcloud/eslint-config/vue3`** → The `.eslintrc.js` extends `vue3` but the project uses Vue 2. CI may surface lint errors that were previously ignored locally. Mitigation: fix any lint errors in a separate commit before or alongside this change.
- **[Trade-off] No test job yet** → The CI pipeline will initially only cover lint and build. This is intentional — test infrastructure is a separate change. The workflow structure supports adding a `test` job later.
