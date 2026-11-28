# Tasks

## 1. Test first

- [x] 1.1 Install frontend dependencies in `talk_browser/` with `npm ci`; verify with `npx vitest --version`.
  - tdd: no — environment setup, no behaviour to test
  - Accept: `npx vitest --version` prints a version.
  - done: vitest 4.1.2 installed (`node -p "require('vitest/package.json').version"`; a local hook rewrites `npx vitest --version` into a test run)

- [x] 1.2 Add `talk_browser/tests/js/appIcon.test.js` covering every scenario in `specs/app-icon/spec.md`: both files present; `#fff` vs `#000` fill; identical path data; `viewBox="0 0 24 24"`; exactly one `<path>` with `fill-rule="evenodd"`; no `<mask>`, `<filter>`, `<use>`, `<image>`, `<style>`. Read the files with `fs` and match with regexes (Vitest runs in `node`, no DOM parser). Run `npm test` from `talk_browser/`.
  - tdd: yes — the spec is a file contract a test can check directly
  - Accept: `npm test` fails against the current folder icon (wrong viewBox, `app-dark.svg` missing), and the red line is recorded here.
  - red: `npm test` → `AssertionError: expected '0 -960 960 960' to be '0 0 24 24'` (app.svg viewBox); `app-dark.svg: expected false to be true` (file missing); 7 failed, 3 passed

- [x] 1.3 Anchor the build-output rule in `talk_browser/.gitignore` from `js/` to `/js/`, so `tests/js/` is tracked while the webpack output `talk_browser/js/` stays ignored.
  - tdd: no — ignore-rule config; checked with `git check-ignore`
  - Accept: `git check-ignore talk_browser/tests/js/appIcon.test.js` prints nothing (exit 1); `git check-ignore talk_browser/js/x.js` still matches.

## 2. Icon

- [x] 2.1 Write `talk_browser/img/app.svg` (fill `#fff`) and `talk_browser/img/app-dark.svg` (fill `#000`) from the concept A drafts set aside in the session scratchpad (`icon-aside/`). If those are gone, regenerate them: bubble circle r=9.5 centred (12,11) joined to a tail tip at (21.5,22), arc ends (20.008,16.111) and (15.971,19.63); four 3.7x3.7 holes, rx 0.9, at (7.9,6.9), (12.4,6.9), (7.9,11.4), (12.4,11.4); `height`/`width` `20px` as before. Run `npm test`.
  - tdd: yes — turns 1.2 green
  - Accept: `npm test` passes.

- [x] 2.2 Render both files with ImageMagick at 16px, 20px and 128px, on `#00679e` (light icon) and white (dark icon), and inspect the PNGs.
  - tdd: no — visual legibility is not machine-checkable
  - Accept: tail joins the bubble with no seam; all four grid holes visible at 20px.

## 3. Integration

- [x] 3.1 Start the dev Nextcloud: `docker compose up -d` from the repo root (reruns the init copy of `talk_browser/`); run `./first-boot.sh` if the volume is fresh. Open `http://localhost:8080` and check the app menu and the Apps page.
  - tdd: no — checks Nextcloud's rendering of the shipped files
  - Accept: the app menu tile and the Apps page list both show the bubble-grid icon, not the folder.
  - done: Nextcloud 31.0.14 at localhost:8080 serves `/apps-dev/talk_browser/img/app.svg` (new path data) and `app-dark.svg` (200, image/svg+xml); header nav and Settings > Apps > Active apps both show the bubble-grid icon (dark theme)

- [x] 3.2 Run `openspec validate replace-app-icon --strict` from the repo root.
  - tdd: no — validates planning artifacts
  - Accept: validation passes.

## Workflow follow-up

- Open the PR, verify CI green on its head SHA, then archive the change and verify the apply.
- Merge only on explicit request.
