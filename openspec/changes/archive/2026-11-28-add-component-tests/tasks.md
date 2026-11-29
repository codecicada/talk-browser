# Tasks

All commands run from `talk_browser/`. The tests pin existing behaviour, so no task is `tdd: yes`. Instead, each component test was shown to fail against a broken copy of its component (a "mutation"), then the component was restored.

## 1. Harness

- [x] 1.1 Add dev dependencies `@vue/test-utils@^1.3.6` and `happy-dom@^21.0.4` to `talk_browser/package.json` with `npm i -D`. Verify: `npm ci` succeeds.
  - tdd: no — dependency change only
  - Acceptance: both appear under `devDependencies` only; `dependencies` is unchanged
- [x] 1.2 Add the `vue2Sfc` Vite plugin to `talk_browser/vitest.config.js` (compile script and template with `vue/compiler-sfc`, drop styles). Keep `environment: 'node'`. Verify: `npm test` runs the existing 3 files unchanged.
  - tdd: no — test scaffolding, no behaviour change
  - Acceptance: `vitest.config.js` still sets `environment: 'node'`; `webpack.config.js` is untouched
- [x] 1.3 Create `talk_browser/tests/js/components/stubs.js` with render-function stubs for `NcAvatar`, `NcButton`, `NcCheckboxRadioSwitch`, `NcEmptyContent`, `NcLoadingIcon`, `NcModal`, `NcTextField` and an `@nextcloud/l10n` stand-in. Verify: a component test that mocks `@nextcloud/vue` with it mounts.
  - tdd: no — test doubles only
  - Acceptance: no test file imports the real `@nextcloud/vue`
- [x] 1.4 Create `talk_browser/tests/js/components/mount.js`: `mount` from `@vue/test-utils` that destroys every mounted wrapper after each test. Verify: `npm test` is green.
  - tdd: no — test scaffolding
  - Acceptance: every component test imports `mount` from `./mount.js`

## 2. Component tests

Each file starts with `// @vitest-environment happy-dom`.

- [x] 2.1 `tests/js/components/ErrorBoundary.test.js`: slot renders; a throwing child shows the fallback and logs to `console.error`; Retry re-mounts the child; a child that throws again shows the fallback again. Verify: `npx vitest run tests/js/components/ErrorBoundary.test.js`.
  - tdd: no — tests pin existing behaviour
  - mutation: `this.hasError = false` in `errorCaptured` → 3 tests fail; `return true` → 4 fail
  - note: removing `renderKey++` fails no test. The `v-if`/`v-else` switch already destroys and re-creates the child, so the key is redundant; the test pins the observable re-mount
  - Acceptance: every `error-boundary` scenario on the component itself has a test
- [x] 2.2 `tests/js/components/LinkList.test.js`: OG metadata is fetched only for intersecting rows, once per URL; the blob URL is revoked when a row leaves the list and on destroy; "Go to message" is `generateUrl('/call/' + token) + '#message_' + messageId` in a new tab; `javascript:`, `data:` and invalid URLs render `href="#"`. Verify: `npx vitest run tests/js/components/LinkList.test.js`.
  - tdd: no — tests pin existing behaviour
  - mutation: each of these fails one or more tests: dropping the `isIntersecting` check; dropping the `ogMeta` dedupe; dropping either `revokeObjectURL`; changing `#message_`; using the raw `item.url` as the title href
  - known bugs (code review, not fixed here, not trivial): a row whose OG meta fetch is still pending is queued again when `filtered` changes; `prefetchOgImages` does not track in-flight fetches, so a second fetch can replace a blob URL without revoking it, and a blob that resolves after its row left the list is kept until destroy. Recorded as three `it.todo` tests in `LinkList.test.js`
  - Acceptance: the `go-to-talk-message` "Go to message" scenarios have tests
- [x] 2.3 `tests/js/components/ConversationPicker.test.js`: order is kept with Note to self first and its "You" badge; the search filters case-insensitively, keeps Note to self first and shows an empty state on no match; a click emits the token; loading hides the list. Verify: `npx vitest run tests/js/components/ConversationPicker.test.js`.
  - tdd: no — tests pin existing behaviour
  - mutation: a case-sensitive filter → 2 fail; emitting the wrong value on click → 1 fails
  - note: Note to self is put first by `useConversations`, not by the picker. The picker test pins that the order survives rendering and filtering
  - Acceptance: filter and ordering are covered
- [x] 2.4 `tests/js/components/MediaGallery.test.js`: thumbnail and lightbox preview URLs use `safeFileId`; unsafe ids give no URL; videos stream from an encoded `safeWebdavUrl` and a traversal path gives no URL; "Open in Files" only for a safe link; Next steps through items. Verify: `npx vitest run tests/js/components/MediaGallery.test.js`.
  - tdd: no — tests pin existing behaviour
  - mutation: bypassing `safeFileId` (thumbnail or lightbox), `safeWebdavUrl` or `safeUrl` each fails one or more tests
  - Acceptance: every URL the gallery renders from API data is checked for a safe and an unsafe input
- [x] 2.5 `tests/js/components/FileList.test.js`: row href goes through `safeUrl` (unsafe or missing gives `#`); MIME icon from `OC.MimeType.getIconUrl` with `file.svg` fallback; name, size and sender render. Verify: `npx vitest run tests/js/components/FileList.test.js`.
  - tdd: no — tests pin existing behaviour
  - mutation: a raw link href → 2 fail; an empty icon fallback → 1 fails
  - note: `FileList` builds no preview or WebDAV URL, so `safeFileId` and `safeWebdavUrl` do not apply; its guard is `safeUrl`
  - Acceptance: the file link and icon paths are covered
- [x] 2.6 `tests/js/components/OverviewPanel.test.js`: Files icons come from `OC.MimeType.getIconUrl`; a missing MIME type asks for `application/octet-stream`; no `OC.MimeType` gives `file.svg`; other sections keep their CSS icon; media thumbnails use `safeFileId`; empty state. Verify: `npx vitest run tests/js/components/OverviewPanel.test.js`.
  - tdd: no — tests pin existing behaviour
  - mutation: an empty icon fallback → 1 fails; bypassing `safeFileId` → 1 fails
  - note: the `overview-file-mime-icons` scenario "missing MIME type falls back to file.svg" holds only through Nextcloud core, which maps `application/octet-stream` to the generic file icon. The test pins what the code does
  - Acceptance: every `overview-file-mime-icons` scenario has a test
- [x] 2.7 `tests/js/components/SettingsPanel.test.js`: About shows `app-version` and `app-licence` from initial state; missing keys and a throwing `loadState` give empty values, not a crash; the repository link opens in a new tab; the toggle is checked when groups are shown and emits the inverted value. Verify: `npx vitest run tests/js/components/SettingsPanel.test.js`.
  - tdd: no — tests pin existing behaviour
  - mutation: emitting `checked` uninverted, dropping the `loadState` fallback, or dropping the `catch` each fails 1 test
  - Acceptance: version, licence and their fallbacks are covered

## 3. Verification

- [x] 3.1 Run `npm ci && npm test && npm run lint && npm run build`. Verify: all pass.
  - tdd: no — verification only
  - Acceptance: the existing 22 tests still pass in `node`; `js/` build output is produced as before
- [x] 3.2 Open the PR. Verify: `lint`, `build`, `test-js`, `test-php (8.1)` and `test-php (8.4)` pass on the head SHA.
  - tdd: no — CI verification
  - Acceptance: all five checks are green by name on the current head SHA
