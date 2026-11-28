# Tasks

## 1. Spec repair

Every task in this section edits one `openspec/specs/<id>/spec.md`. Each one
gets a `# <id> Specification` title (replacing any existing title line) and a
`## Purpose` of one or two sentences, 50+ characters, drawn from what its
requirements say. It also gets a single `## Requirements` header above the
first requirement, replacing `## ADDED Requirements` or a bare/old header.
Requirement and scenario text stays byte-for-byte unchanged.

- tdd: no (all of 1.x) — header repair of planning artifacts, checked by the OpenSpec validator
- Accept (each): `openspec validate <id> --type spec --strict` passes;
  `openspec list --specs` shows the same requirement count as
  `grep -c '^### Requirement' openspec/specs/<id>/spec.md`; `git diff` of the
  file touches only the title, Purpose and Requirements header lines.

- [x] 1.1 `browser-history-navigation` (`## ADDED Requirements`, 5 requirements)
- [x] 1.2 `error-boundary` (`## ADDED Requirements`, 5)
- [x] 1.3 `go-to-talk-message` (title `# go-to-talk-message`, no section headers, 3)
- [x] 1.4 `l10n-french` (`## ADDED Requirements`, 3)
- [x] 1.5 `l10n-infrastructure` (`## ADDED Requirements`, 7)
- [x] 1.6 `link-scan-cancellation` (`## ADDED Requirements`, 3)
- [x] 1.7 `link-scan-depth` (title `# Spec: Link Scan Depth`, `## Requirements` without Purpose, 3)
- [x] 1.8 `og-image-response-hardening` (title `# Spec: …`, no Purpose, 4)
- [x] 1.9 `overview-file-mime-icons` (title `# Spec: …`, no Purpose, 1)
- [x] 1.10 `settings-modal` (`## ADDED Requirements`, 5)
- [x] 1.11 `ssrf-protection` (starts at `### Requirement:`, no title or headers, 5)
- [x] 1.12 `url-routing` (`## ADDED Requirements`, 2)

- [x] 1.13 Run `openspec validate --specs --strict` from the repo root.
  - tdd: no — validator run
  - Accept: 14 passed, 0 failed. If a requirement description over 500
    characters fails strict, record it here and stop: splitting a requirement
    is out of scope for this change.
  - done: `Totals: 14 passed, 0 failed (14 items)`; `openspec list --specs` counts equal the grep counts for all 14 specs.

## 2. Release archive without css/

- [x] 2.1 In `talk_browser/tests/js/releaseVersion.test.js`, add a `make release` case with matching versions. In the temp app, create the six runtime folders, each holding one file, plus `css/stray.css` and `src/main.js`. Run `make release` with the stub `npm`. List the zip written to the temp root (`unzip -Z1`) and assert that its top-level folders under `talk_browser/` are exactly `appinfo`, `img`, `js`, `l10n`, `lib` and `templates`.
  - tdd: yes — archive contents are directly testable through the zip listing
  - Accept: `npm test` from `talk_browser/` fails before 2.2 with `css` in the listing; the red line is recorded here.
  - red: `npm test` → `AssertionError: expected [ 'appinfo', 'css', 'img', 'js', …(3) ] to deeply equal [ Array(6) ]`; 1 failed, 13 passed

- [x] 2.2 In `talk_browser/Makefile`, remove the `$(APP_ID)/css \` line from the `release` zip command.
  - tdd: yes — turns 2.1 green
  - Accept: `npm test` passes; `make -n release` from `talk_browser/` names no `css` path.
  - done: `npm test` 14/14; `make -n release | grep -c css` → 0

## 3. Integration

- [x] 3.1 Scan `git diff origin/main` and the commit messages for private details: no host, IP address, VM id or personal path from the maintainer's environment.
  - tdd: no — review of a public diff
  - Accept: the scan finds nothing.
  - done: only hit is the public RFC address ranges already in `ssrf-protection`, shown as diff context

- [x] 3.2 Run `openspec validate repair-main-spec-structure --strict` and `openspec validate --specs --strict` from the repo root.
  - tdd: no — validates planning artifacts
  - Accept: both pass.
  - done: change valid; `Totals: 14 passed, 0 failed (14 items)`

## Workflow follow-up

- Open the PR. If the repository still has no CI, archiving needs the maintainer's explicit OK on local evidence.
- Archive, verify the apply (`release-archive` lists six folders and no `css/`), and merge only on explicit request.
