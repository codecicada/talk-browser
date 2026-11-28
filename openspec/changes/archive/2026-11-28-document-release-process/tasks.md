# Tasks

## 1. Spec repair

- [x] 1.1 Repair `openspec/specs/release-archive/spec.md`: add a `# release-archive Specification` title and a `## Purpose` section (one or two sentences, 50+ characters, on building the distributable app archive), and rename `## ADDED Requirements` to `## Requirements`. Leave every requirement and scenario text unchanged.
  - tdd: no — header repair of a planning artifact, checked by the OpenSpec validator
  - Accept: `openspec validate release-archive --type spec --strict` passes; `openspec show release-archive --type spec --json` lists 3 requirements; `git diff` shows only header lines changed.

## 2. Version guard

- [x] 2.1 Add `talk_browser/tests/js/releaseVersion.test.js`. For each case, copy `Makefile`, `appinfo/info.xml` and `package.json` into a fresh temp dir (`os.tmpdir()`), set the two versions, and run `make check-version` there with `spawnSync`. Cases: both `1.0.13` → exit 0; `info.xml` `1.0.13` vs `package.json` `1.0.12` → non-zero exit and output naming both. Also run `make release` with mismatched versions and a stub `npm` first on `PATH` that writes a marker file, and assert it exits non-zero with no marker (no build ran). (`make -n` was planned first, but it runs no recipe, so the check itself would never execute.)
  - tdd: yes — the guard's behaviour is directly testable through make's exit code
  - Accept: `npm test` from `talk_browser/` fails before 2.2 (no `check-version` target), and the red line is recorded here.
  - red: `npm test` → `make: *** No rule to make target 'check-version'.  Stop.`; mismatched `make release` → `expected +0 not to be +0` (it built and zipped); 3 failed, 10 passed

- [x] 2.2 In `talk_browser/Makefile`, add a `check-version` target that reads `<version>` from `appinfo/info.xml` and `version` from `package.json` with `node`, prints both and exits 1 when they differ. Make `release` depend on `check-version` before `build`, add both to `.PHONY`, and list `check-version` in `help`.
  - tdd: yes — turns 2.1 green
  - Accept: `npm test` passes; `make help` lists `check-version`.
  - done: the check lives in `talk_browser/scripts/check-version.js` (an inline `node -e` with backslash continuations reached node as literal `\` and failed to parse); `scripts/` is not in the release archive. `npm test` 13/13.

- [x] 2.3 Run `make check-version` from `talk_browser/` on the real tree.
  - tdd: no — confirms the current versions agree
  - Accept: exits 0 and reports `1.0.12` for both files.

## 3. Release documentation

- [x] 3.1 Write `RELEASING.md` at the repo root. Cover, in order:
  - bump `<version>` in `talk_browser/appinfo/info.xml` and `version` in `talk_browser/package.json`, then commit;
  - run `make release` (which runs `check-version` first) and confirm `talk_browser-X.Y.Z.zip` appears beside `talk_browser/`;
  - tag `vX.Y.Z` on the release commit and push the tag;
  - `gh release create vX.Y.Z` with the zip attached;
  - install on a Nextcloud server: back up, extract into a directory listed in `apps_paths`, owned by the web server user, run `occ upgrade` (or `occ app:enable talk_browser` on first install), verify with `occ app:list`;
  - note that a Nextcloud major upgrade disables apps whose `info.xml` `max-version` it exceeds.
  Keep it generic: no hostnames, IP addresses, VM ids or personal paths.
  - tdd: no — documentation
  - Accept: every command named exists (`make help`, `gh release create --help`); `grep -nE '([0-9]{1,3}\.){3}[0-9]{1,3}|/home/|\.com\b' RELEASING.md` prints nothing except public URLs such as github.com or nextcloud.com.

- [x] 3.2 Replace the README's "App Store publishing (when ready)" section with a short "Releasing" section pointing to `RELEASING.md`.
  - tdd: no — documentation
  - Accept: `grep -n 'App Store publishing' README.md` prints nothing; the link target exists.

## 4. Integration

- [x] 4.1 Scan the whole change for private details before pushing: `git diff origin/main` and the commit messages must name no host, IP address, VM id or personal path from the maintainer's environment.
  - tdd: no — review of a public diff
  - Accept: the scan finds nothing.
  - done: only hit is the literal `/home/` inside task 3.1's own grep pattern, not a private path

- [x] 4.2 Run `openspec validate document-release-process --strict` from the repo root.
  - tdd: no — validates planning artifacts
  - Accept: validation passes.

## Workflow follow-up

- Open the PR. The repository has no CI yet, so archive needs the maintainer's explicit call on local evidence.
- Archive, verify the apply, merge only on explicit request.
- Cut the 1.0.13 release by following `RELEASING.md`.
