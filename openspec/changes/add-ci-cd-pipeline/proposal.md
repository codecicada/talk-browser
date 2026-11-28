## Why

The Talk Browser project has no CI/CD configuration. There are no GitHub Actions workflows, no automated linting checks, and no build verification on pull requests. This means code quality issues and build failures can slip into the main branch undetected. Adding CI/CD now establishes a quality gate before the codebase grows further.

## What Changes

- Add a GitHub Actions workflow that runs ESLint (`npm run lint`) on every push and pull request
- Add a GitHub Actions workflow that verifies the webpack production build (`npm run build`) succeeds on every pull request
- Configure workflows to use Node.js 20+ as required by the project's `engines` field
- Structure workflows to allow future addition of test jobs once test infrastructure exists

## Capabilities

### New Capabilities
- `ci-cd-pipeline`: GitHub Actions workflows for automated linting and build verification on PRs and pushes

### Modified Capabilities
<!-- None - no existing specs are affected -->

## Impact

- **New files**: `.github/workflows/lint.yml`, `.github/workflows/build.yml` (or a combined workflow)
- **Dependencies**: No new npm dependencies; uses existing `lint` and `build` scripts from `package.json`
- **GitHub**: Requires GitHub Actions enabled on the `github.com/codecicada/talk_browser` repository
- **Working directory**: Workflows must set `working-directory: talk_browser/` since the npm project lives in a subdirectory
