# Design

## Context

See proposal.md - Why. The dev stack (`docker-compose.yml`) fixes `container_name: nextcloud_app`, `nextcloud_db`, `nextcloud_fix_perms` and port `8080`. `first-boot.sh`, `sync-app.sh` and the l10n targets of `talk_browser/Makefile` address `nextcloud_app` by name. Vitest only includes `tests/js/**`; the release zip only packs `appinfo lib templates js img l10n`.

## Decision 1: Project-scoped compose stack

**Decision.** Remove every `container_name`. Publish `"${NC_PORT:-8080}:80"`. Scripts run `docker compose exec`/`cp` from the repository root, so `COMPOSE_PROJECT_NAME` (or `-p`) selects the stack. `NEXTCLOUD_TRUSTED_DOMAINS` stays `localhost`: Nextcloud matches trusted domains without the port.

`first-boot.sh` waits for `status.php` from inside the container instead of `occ status`. `occ` reports `installed` before the post-installation hook rewrites `apps_paths`; installing Talk in that window puts it in `custom_apps`, which the hook then drops. It also fails when `spreed` is not enabled afterwards.

`fix-perms` copies `talk_browser/` without `node_modules/` and `tests/`: `/apps-dev` is served over HTTP, and `tests/e2e/` holds a signed-in session. It copies into the existing folder (the old `cp -r` nested a second `talk_browser/` on every restart), and `nextcloud` waits for it to complete.

**Consequences.**
- Defaults are unchanged: `docker compose up -d`, then `./first-boot.sh`, on `http://localhost:8080`.
- A fast first-boot no longer loses Talk.
- Containers get compose names (`<project>-nextcloud-1`). Commands that used `docker exec nextcloud_app` move to `docker compose exec nextcloud`.
- On the next `docker compose up -d`, compose recreates an existing stack's containers under the new names; volumes keep their names, so data survives.

**Alternatives.**
- *A second compose file for e2e:* duplicates the stack and drifts.
- *Keep names, override in CI only:* local parallel runs still collide.

## Decision 2: Playwright in its own package under `talk_browser/tests/e2e/`

**Decision.** `tests/e2e/package.json` and lockfile hold `@playwright/test`; the app's `package.json` is untouched. A global setup logs in as the dev `admin` once and saves the storage state. `seed.mjs` creates the fixture conversation through the Talk OCS API and the WebDAV API (admin/admin, dev only), writes `{ token, linkMessageId }` to `.seed.json`, and replaces an existing conversation of the same name. It also disables `firstrunwizard`, whose welcome dialog covers the page on a fresh stack.

**Consequences.**
- App installs and CI jobs don't download browsers.
- Fixtures are generated in the seed script (a 1x1 PNG, a text file): no binary in git.
- `tests/e2e/` is outside the release zip and the Vitest include by construction.

**Alternatives.**
- *Add Playwright to the app package:* slows every `npm ci`, including CI's lint/build/test jobs.
- *Seed with `occ`:* `occ` cannot post chat messages or share files into Talk.

## Decision 3: Error boundary via malformed API data

**Decision.** The error-boundary flow intercepts `/share/overview` and returns `{ media: [null] }`. The overview renders `item.id` of `null`, a real render error that `ErrorBoundary` must catch.

**Consequences.** Covers the real wiring (`errorCaptured`, fallback, navigation still usable) with no test-only code in the app.

**Alternatives.** A test-only query flag that throws: ships test code to production.

## Decision 4: Separate, non-blocking workflow

**Decision.** `.github/workflows/e2e.yml` runs on `workflow_dispatch` and nightly. It builds the app, boots the stack, runs `first-boot.sh`, seeds, runs Playwright, uploads the report and traces on failure, and always tears down.

**Consequences.** Pull requests keep their five fast checks. A nightly failure points at `main`, not at a PR.

**Alternatives.** On every pull request: several minutes of boot per PR; can be enabled later.
