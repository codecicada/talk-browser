# Tasks

Paths are relative to `talk_browser/`. Baseline on `main` at `eef50ec`: `walk('src')` in `tests/js/l10nSync.test.js` yields 22 `.js`/`.vue` paths.

## 1. Replace the helper

- [x] 1.1 Record the baseline file list: run `walk('src').sort()` from the current test code under Node 24 and save the output to the scratchpad. Verify: the list has 22 entries, all starting with `src/`. Acceptance: saved before any edit.
  - tdd: no — captures the reference for 1.3; nothing to fail yet
  - result: Node v24.22.3, 22 paths, all under `src/`; baseline suite 241/241 in 21 files
- [x] 1.2 In `tests/js/l10nSync.test.js`, remove `walk` and its comment; build `sourceFiles` from `readdirSync(appRoot + 'src', { recursive: true })`, keep paths matching `/\.(js|vue)$/`, prefix with `src/`, keep `.sort()` (see design.md ADR 1). Verify: `grep -n 'walk' tests/js/l10nSync.test.js` prints nothing. Acceptance: no other line in the file changes, apart from a one-line comment on `sourceFiles`.
  - tdd: no — behaviour-preserving refactor; 1.3 and the existing tests are the proof
  - result: `grep -n walk` prints nothing; diff is 5 insertions, 6 deletions in the test file
- [x] 1.3 Compare the new `sourceFiles` with the 1.1 baseline under Node 24. Verify: the two lists are identical (same 22 paths, same order). Acceptance: any difference blocks the change.
  - tdd: no — equality check, not a new behaviour
  - result: `diff` of baseline and new list is empty; 22 paths, same order

## 2. Integration

- [x] 2.1 Run `npm test`, `npm run test:coverage` and `npm run lint`. Verify: all tests pass, the coverage gate holds, lint reports no errors or warnings. Acceptance: the same test count as on `main`.
  - tdd: no — runs the existing suite
  - result: `npm test` 241/241 in 21 files; `npm run test:coverage` exit 0, 100% on all four metrics; `npm run lint` exit 0

## Workflow follow-up

- Open the PR; confirm every required CI check is green on its head SHA.
- Archive with `openspec archive use-recursive-readdir` (the change sets `skip_specs: true`) and delete `todo/use-recursive-readdir.md` in the archive commit.
- Verify the archive: `openspec/specs/` unchanged.
