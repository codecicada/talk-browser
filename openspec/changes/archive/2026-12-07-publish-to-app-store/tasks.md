# Tasks

## 1. Archives

- [x] 1.1 Add `stage` and `archives` targets to `talk_browser/Makefile`; `release` = check-version + build + stage + archives; `help` lists them; add `build/` and `*.tar.gz` to `.gitignore`.
  - tdd: yes — extend `tests/js/releaseVersion.test.js` first: tar.gz exists, file list equals zip, stale `build/talk_browser/appinfo/signature.json` dropped by `stage`, `archives` packs a changed stage without running npm.
  - accept: `npx vitest run tests/js/releaseVersion.test.js` passes; `make release` writes both archives at the repo root.
  - red: `npx vitest run tests/js/releaseVersion.test.js` → `make: *** No rule to make target 'stage'.  Stop.`
- [x] 1.2 Add `talk_browser/scripts/check-archives.sh <version>`: one top-level `talk_browser/`, `talk_browser/appinfo/info.xml` present, zip and tar.gz lists equal, tarball ≤ 20 MB; non-zero exit naming the failure.
  - tdd: yes — tests in `tests/js/releaseVersion.test.js` for a good pair and for a pair whose lists differ.
  - accept: tests pass; script passes on a real `make release` output.
  - red: `npx vitest run tests/js/releaseVersion.test.js` → `sh: 0: cannot open .../scripts/check-archives.sh: No such file`

## 2. Store metadata

- [x] 2.1 Reorder `talk_browser/appinfo/info.xml` to XSD order; add `<website>`; description says "Talk Browser" and lists current features (sort, settings).
  - tdd: yes — `xmllint --noout --schema info.xsd talk_browser/appinfo/info.xml` fails on the current file (red), passes after.
  - accept: xmllint exits 0; `tests/js/licence.test.js` still passes.
  - red: `xmllint --noout --schema info.xsd talk_browser/appinfo/info.xml` → `info.xml:6: Schemas validity error : Element 'namespace': This element is not expected. Expected is one of ( name, summary ).`
- [x] 2.2 Take a screenshot from the dev stack with seeded fake conversations; save `docs/screenshots/talk-browser.png` (≤ 2 MiB); add `<screenshot>` raw URL on `main`.
  - tdd: no — image asset.
  - accept: file ≤ 2 MiB, shows no real data; xmllint still passes.
- [x] 2.3 Add a vitest check that every `<screenshot>` URL in `info.xml` maps to an existing file under `docs/screenshots/` of at most 2 MiB, and that the description says "Talk Browser".
  - tdd: yes — written before 2.2 lands the image (red: file missing).
  - accept: `npx vitest run` passes.
  - red: `npx vitest run tests/js/appStoreMetadata.test.js` → `.../docs/screenshots/talk-browser.png is missing: expected false to be true`

## 3. CI

- [x] 3.1 In `.github/workflows/ci.yml` `build` job: after `npm run build`, fetch the XSD and `xmllint` `info.xml`, run `make stage archives` and `scripts/check-archives.sh`.
  - tdd: no — workflow config; verified by the PR's `build` check.
  - accept: `actionlint` clean; `build` green on the PR; job names unchanged.

## 4. Publish workflow

- [x] 4.1 Add `.github/workflows/appstore-publish.yml` per design D4–D6 (release published; tag/version check; build; secrets gate; occ sign; archives; `gh release upload --clobber`; push action pinned to the v1.0.3 SHA).
  - tdd: no — runs only on a release; verified by 4.2 and actionlint.
  - accept: `actionlint` clean; no secret echoed; key written under `$RUNNER_TEMP`.
- [x] 4.2 Run the signing step locally against the dev stack's occ with a throwaway key and self-signed `CN=talk_browser` cert on `build/talk_browser`; check `appinfo/signature.json` appears and both archives contain it.
  - tdd: no — manual integration check of 4.1's commands.
  - accept: signature.json in both archives; throwaway key deleted.

## 5. Docs

- [x] 5.1 Update `RELEASING.md`: archives now built by the workflow; `gh release create` without assets; one-time store setup (account, key + CSR, certificate PR, register, token, secrets) with exact commands; no host details.
  - tdd: no — docs.
  - accept: commands match the workflow and store docs; steward public-text check passes.

## Workflow follow-up

- Open PR, verify green, archive, verify the apply, merge only on request.
- After merge: list unreleased shipped changes and ask about cutting 1.1.1.
