# Tasks

## 1. Test first

- [x] 1.1 Add `talk_browser/tests/js/licence.test.js`: read `LICENSE` (repo root), `appinfo/info.xml` and `lib/Controller/PageController.php` with `fs`; assert `LICENSE` starts with `MIT License`, `<licence>` is `MIT`, and the `app-licence` initial state string is `MIT`. Run `npm test` from `talk_browser/`.
  - tdd: yes — the spec is a file contract a test can check directly
  - Accept: `npm test` fails on `info.xml` and `PageController.php` (both `AGPL-3.0-or-later`); red line recorded here.
  - red: `npx vitest run tests/js/licence.test.js` → `AssertionError: expected 'AGPL-3.0-or-later' to be 'MIT'` (info.xml and PageController); 2 failed, 1 passed

## 2. Licence

- [x] 2.1 Set `<licence>MIT</licence>` in `talk_browser/appinfo/info.xml` and `provideInitialState('app-licence', 'MIT')` in `talk_browser/lib/Controller/PageController.php`. Run `npm test`.
  - tdd: yes — turns 1.1 green
  - red: same run as 1.1 → `AssertionError: expected 'AGPL-3.0-or-later' to be 'MIT'`
  - Accept: `npm test` passes.
  - done: `npm test` → 3 files, 17 tests passed

- [x] 2.2 Run `npm run lint` in `talk_browser/` and `openspec validate align-licence-with-mit --strict` at the repo root.
  - tdd: no — lint and spec validation, no behaviour
  - Accept: both exit 0.
  - done: lint exit 0; `Change 'align-licence-with-mit' is valid`
