# Tasks

Commands run from `talk_browser/`.

## 1. Listing order

- [x] 1.1 In `tests/js/appStoreMetadata.test.js`, assert the `<screenshot>` file names are `overview.png`, `media.png`, `links.png`, `locations.png`, in that order.
  - tdd: yes — scenario *Screenshots in listing order*
  - accept: fails on the single `talk-browser.png` before 1.2
  - red: `npx vitest run tests/js/appStoreMetadata.test.js` → `AssertionError: expected [ 'talk-browser.png' ] to deeply equal [ 'overview.png', 'media.png', …(2) ]`
- [x] 1.2 Take the four screenshots on the local dev stack (`docker compose`, made-up seed data, light theme, 1440 px wide) into `docs/screenshots/`; list them in `appinfo/info.xml` in that order; delete `docs/screenshots/talk-browser.png`.
  - tdd: yes — turns 1.1 green; scenario *Screenshot resolves* is the existing test
  - accept: `npx vitest run tests/js/appStoreMetadata.test.js` passes; `xmllint --schema` passes in CI `build`; each PNG is under 2 MiB; the Voice notes tab shows its icon

## Workflow follow-up

- Open the PR, verify CI green by name, archive, verify the applied delta. Merge only on request. The listing changes with the next release.
