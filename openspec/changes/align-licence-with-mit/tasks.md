# Tasks

## 1. Test first

- [ ] 1.1 Add `talk_browser/tests/js/licence.test.js`: read `LICENSE` (repo root), `appinfo/info.xml` and `lib/Controller/PageController.php` with `fs`; assert `LICENSE` starts with `MIT License`, `<licence>` is `MIT`, and the `app-licence` initial state string is `MIT`. Run `npm test` from `talk_browser/`.
  - tdd: yes — the spec is a file contract a test can check directly
  - Accept: `npm test` fails on `info.xml` and `PageController.php` (both `AGPL-3.0-or-later`); red line recorded here.

## 2. Licence

- [ ] 2.1 Set `<licence>MIT</licence>` in `talk_browser/appinfo/info.xml` and `provideInitialState('app-licence', 'MIT')` in `talk_browser/lib/Controller/PageController.php`. Run `npm test`.
  - tdd: yes — turns 1.1 green
  - Accept: `npm test` passes.

- [ ] 2.2 Run `npm run lint` in `talk_browser/` and `openspec validate align-licence-with-mit --strict` at the repo root.
  - tdd: no — lint and spec validation, no behaviour
  - Accept: both exit 0.
