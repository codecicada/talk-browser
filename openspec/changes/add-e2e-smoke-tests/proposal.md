# Proposal

**TL;DR**
- Nothing automated runs the built app inside Nextcloud; broken routes or CSP errors surface only in manual checks.
- Add Playwright smoke tests against the docker-compose stack, with a seeded conversation and five flows.
- Run them in a separate workflow, on demand and nightly; make the dev stack project-scoped so stacks don't collide.

## Why

Releases are proven by clicking through the dev stack. Two worktrees cannot run that stack at once: container names and port 8080 are fixed.

## What Changes

- `docker-compose.yml` drops `container_name`s and publishes `${NC_PORT:-8080}`; `first-boot.sh`, `sync-app.sh` and the l10n Make targets use `docker compose`.
- `talk_browser/tests/e2e/`: its own Playwright package, a seed script, five flows.
- `.github/workflows/e2e.yml`: `workflow_dispatch` and nightly.

## Capabilities

### New Capabilities

### Modified Capabilities
- `ci-cd-pipeline`: a scheduled end-to-end smoke workflow; its npm steps run in `tests/e2e/`.

## Non-goals

- A Nextcloud version matrix; required e2e checks on pull requests.

## Impact

Dev stack scripts, README, `talk_browser/tests/e2e/`, a new workflow.
