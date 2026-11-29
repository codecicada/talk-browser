---
slug: add-e2e-smoke-tests
title: Add Playwright smoke tests against the dev Nextcloud stack
created: 2026-11-28
source: testing-strategy review on 2026-11-28; step 7 of its plan
---

## Why

Releases are proven by hand today: the deploy runbook ends with a signed-in
browser check, and the dev stack in `docker-compose.yml` is checked by
clicking through it. Nothing automated runs the built app inside Nextcloud,
so the next manual check is the first place a broken route, a CSP error or an
initial-state mismatch shows up.

## What

- Playwright under `talk_browser/tests/e2e/`, run against the
  `docker-compose.yml` stack. `first-boot.sh` already installs Talk (`spreed`)
  and enables `talk_browser`.
- A seed step that creates one conversation with an image, a file and a
  message containing a link, through the Talk OCS API or `occ`.
- About five flows:
  - open the app, pick the seeded conversation, and switch through every tab
  - a deep link `/{token}/links` opens the Links tab
  - back and forward restore the tab (`browser-history-navigation` spec)
  - "Go to message" opens Talk at the right message
  - a component error shows the error boundary, not a blank page
- A separate workflow on `workflow_dispatch` and a nightly schedule, not
  required on pull requests at first.

## Open questions

- `docker-compose.yml` fixes `container_name` and port 8080, so stacks from two
  worktrees collide. The 2026-11-28 session hit this. Make names and ports
  project-scoped first?
- How much CI time is acceptable? Boot, Talk install and seeding may take
  several minutes.
- Pin the Nextcloud image to match production's major, test a matrix up to
  `max-version`, or both?
