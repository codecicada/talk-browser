# Tasks

Commands run from the repository root unless a task says otherwise. Local runs use their own project and port, e.g. `P=tb-e2e-xxxx`, `NC_PORT=18080`, and never touch the default project.

## 1. Project-scoped dev stack

- [x] 1.1 In `docker-compose.yml`, remove the three `container_name` lines and publish `"${NC_PORT:-8080}:80"`. Verify: `docker compose config` (no env) shows `published: "8080"` and no `container_name`; `NC_PORT=18080 docker compose config` shows `18080`.
  - tdd: no — configuration
  - Acceptance: `grep -c container_name docker-compose.yml` prints `0`
- [x] 1.2 In `first-boot.sh`, run `occ` through `docker compose exec -T -u 33 nextcloud`, from the script's directory, wait for `status.php` (served only after the entrypoint hooks) instead of `occ status`, and print the URL with `${NC_PORT:-8080}`. Verify: `COMPOSE_PROJECT_NAME=$P NC_PORT=18080 ./first-boot.sh` installs `spreed` and enables `talk_browser` on the `$P` stack.
  - tdd: no — dev script, exercised by the e2e run
  - Acceptance: no `nextcloud_app` left in the file
- [x] 1.3 In `sync-app.sh`, check the service with `docker compose ps -q nextcloud`, copy with `docker compose cp`, run `occ` with `docker compose exec`. Verify: `COMPOSE_PROJECT_NAME=$P ./sync-app.sh` succeeds; without a running stack it prints the error and exits 1.
  - tdd: no — dev script
  - Acceptance: no `nextcloud_app` left in the file
- [x] 1.4 In `talk_browser/Makefile`, make `l10n-extract`/`l10n-compile` use `docker compose -f ../docker-compose.yml exec|cp nextcloud`. Verify: `make -n l10n-extract` prints `docker compose` commands.
  - tdd: no — dev tooling
  - Acceptance: no `nextcloud_app` left in the file
- [x] 1.5 In `README.md`, replace `docker exec -u 33 nextcloud_app` with `docker compose exec -u 33 nextcloud`, and document `NC_PORT` / `COMPOSE_PROJECT_NAME` and the e2e tests. Verify: `grep -rn nextcloud_app README.md` prints nothing.
  - tdd: no — docs
  - Acceptance: the default workflow text (`docker compose up -d`, `./first-boot.sh`, port 8080) is unchanged

- [x] 1.6 In `docker-compose.yml`, make `fix-perms` copy `talk_browser/` without `node_modules/` and `tests/` (tar with excludes, into the existing folder), and make `nextcloud` wait for it with `condition: service_completed_successfully`. Verify: after a run, `docker compose exec nextcloud ls -A /apps-dev/talk_browser` lists no `tests` or `node_modules`, `GET /apps-dev/talk_browser/tests/e2e/.auth/admin.json` returns 404, and a second `up -d` creates no nested `talk_browser/talk_browser`.
  - tdd: no — configuration
  - Acceptance: the e2e session file is never served over HTTP

## 2. Playwright package

- [x] 2.1 Create `talk_browser/tests/e2e/package.json` (`@playwright/test`), its lockfile, `.gitignore` (`node_modules/`, `test-results/`, `playwright-report/`, `.auth/`, `.seed.json`) and `playwright.config.js` (Chromium, `BASE_URL` default `http://localhost:8080`, global setup, trace kept on failure). Verify: in `talk_browser/tests/e2e/`, `npm ci && npx playwright test --list` lists the specs.
  - tdd: no — scaffolding
  - Acceptance: `talk_browser/package.json` is unchanged
- [x] 2.2 Create `talk_browser/tests/e2e/seed.mjs`: upload a generated 1x1 PNG and a text file over WebDAV, disable `firstrunwizard`, delete any `E2E fixture` conversation and create it again, share both files into it, post a message with `https://example.com/e2e-link`, write `.seed.json`. Verify: running it twice against `$P` exits 0 and leaves one `E2E fixture`.
  - tdd: no — fixture setup, checked by the flows
  - Acceptance: `.seed.json` holds `token` and `linkMessageId`
- [x] 2.3 Create `talk_browser/tests/e2e/global-setup.js`: log in as `admin`, save storage state to `.auth/admin.json`. Verify: the file exists after a run.
  - tdd: no — scaffolding
  - Acceptance: specs start signed in

## 3. Flows

- [x] 3.1 `specs/tabs.spec.js`: open the app, pick `E2E fixture`, click every tab; each becomes selected and the URL ends with its id; media shows the image, files shows the file, links shows the link.
  - tdd: yes — written before the stack was configured for it, so its first run fails
  - red: `npx playwright test` → `locator.click: Test timeout of 60000ms exceeded.` (first-run wizard covered the page; fixed in the seed)
  - Acceptance: passes on the seeded stack
- [x] 3.2 `specs/deep-link.spec.js`: `/apps/talk_browser/{token}/links` opens with the Links tab selected and the link visible. Prove it can fail by pointing it at another tab, then restore.
  - tdd: yes — the bogus-tab variant is the red
  - red: `npx playwright test specs/deep-link.spec.js` with `appPath(token, 'bogus')` → `Error: expect(locator).toBeVisible() failed`
  - Acceptance: passes; the bogus variant fails
- [x] 3.3 `specs/history.spec.js`: overview, then media, then links; Back restores media, Back restores overview, Forward restores media.
  - tdd: yes — first run fails
  - red: `npx playwright test` → `Expected pattern: /\/apps\/talk_browser\/fmszw43z\/overview$/` received the Note to Self token (`/index.php/` paths are not parsed by the app when pretty URLs are on; specs now use pretty URLs)
  - Acceptance: `aria-selected` and URL match after each step
- [x] 3.4 `specs/go-to-message.spec.js`: click "Go to message"; the new tab URL is `/call/{token}#message_{linkMessageId}` and Talk shows the message.
  - tdd: yes — first run fails
  - red: `npx playwright test` → `Error: expect(locator).toHaveAttribute(expected) failed` (link card not found, same `/index.php/` path cause)
  - Acceptance: passes on the seeded stack
- [x] 3.5 `specs/error-boundary.spec.js`: route `**/share/overview**` to `{ media: [null] }`; "Something went wrong" and "Retry" show, the conversation list still works.
  - tdd: yes — a well-formed overview must not trip it
  - red: `npx playwright test specs/error-boundary.spec.js` with `data: { media: [] }` → `Error: expect(locator).toBeVisible() failed`
  - Acceptance: passes; no blank page

## 4. Workflow

- [x] 4.1 Create `.github/workflows/e2e.yml` (`workflow_dispatch`, nightly `schedule`): build app, `docker compose up -d`, `./first-boot.sh`, seed, Playwright, upload report on failure, `docker compose down -v` always. Verify: YAML parses; no `pull_request` trigger.
  - tdd: no — CI config, runs only on `main`
  - Acceptance: matches the ADDED `ci-cd-pipeline` requirement

## 5. Verify

- [x] 5.1 Full local run on `$P`/18080: boot, first-boot, seed, `BASE_URL=http://localhost:18080 npx playwright test`; then `docker compose -p $P down -v`. Verify: 5 passed; `docker ps -a --filter label=com.docker.compose.project=$P` is empty.
  - tdd: no — verification
  - Acceptance: all flows pass, nothing of `$P` remains
- [x] 5.2 In `talk_browser/`: `npm run lint && npm test && npm run build`. Verify: all green.
  - tdd: no — regression check
  - Acceptance: Vitest does not pick up `tests/e2e/`
