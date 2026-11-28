## Context

The `talk_browser` app is built with a standard Nextcloud Vue 2 + webpack setup. The JS source lives in `src/`, compiled by `npm run build` into `js/`. PHP backend is in `lib/`, templates in `templates/`, translations in `l10n/`. There is currently no way to produce a release zip — it has to be assembled by hand, which is error-prone.

The Makefile already manages the l10n workflow via Docker. A `release` target fits naturally into the same file.

## Goals / Non-Goals

**Goals:**
- Add a single `make release` command that runs the full build and produces a correctly scoped, versioned zip archive.
- The archive name includes the version read from `package.json` (single source of truth).
- Only runtime files are included; all dev/source files are excluded.
- The zip is written to the project root (parent of `talk_browser/`) for easy access.

**Non-Goals:**
- Uploading to the Nextcloud App Store (out of scope — manual step after release).
- Code signing (can be layered on later).
- CI/CD pipeline integration (separate change).
- Windows compatibility (the Makefile targets are for the Linux/macOS dev environment).

## Decisions

### 1. Use `make release` in the Makefile

**Decision:** Add a `release` target to the existing `talk_browser/Makefile`.

**Rationale:** The Makefile is already the orchestration file for app-level build tasks (`l10n-extract`, `l10n-compile`). Adding `release` here keeps everything in one place. Developers already know to look here.

**Alternatives considered:**
- Shell script (`release.sh`) at project root — less discoverable, inconsistent with existing workflow.
- `npm run release` script in `package.json` — npm scripts can't easily run `zip` with multi-path inclusion and version extraction in a cross-platform way; Makefile is more appropriate for file system orchestration.

### 2. Read version from `package.json` using `node -p`

**Decision:** Extract the version with `node -p "require('./package.json').version"` inside the Makefile.

**Rationale:** `package.json` is the single source of truth for the version (also synced with `appinfo/info.xml`). Using `node -p` avoids any dependency on `jq` or `python3`, since `node` is already a dev prerequisite.

**Alternatives considered:**
- `grep`/`sed` on `package.json` — fragile, not worth it when node is available.
- Reading from `appinfo/info.xml` via `php` — adds PHP as a Makefile dependency; `node` is already required.

### 3. Zip from the parent directory with explicit include list

**Decision:** Run `zip` from the directory containing `talk_browser/` (i.e., `..` relative to the Makefile), explicitly listing the six subdirectories to include.

**Rationale:** Nextcloud expects the zip to contain a top-level `talk_browser/` folder. Running from the parent and zipping `talk_browser/appinfo talk_browser/lib ...` achieves this naturally. An explicit include list is safer than using `--exclude` patterns, which can silently miss new dev files added in the future.

**Include list:** `appinfo/` `lib/` `templates/` `js/` `css/` `img/` `l10n/`
**Output path:** `../talk_browser-<version>.zip` (relative to `talk_browser/` → project root)

## Risks / Trade-offs

- **[Risk] `js/` or `css/` may be stale if `npm run build` was not run** → Mitigation: `release` depends on `build` as a prerequisite, so `make release` always rebuilds first.
- **[Risk] Source maps add ~8 MB to the zip** → Trade-off: included by default (good for bug reports); developers can strip them manually if needed. Can be excluded later with an `--exclude "*.map"` flag.
- **[Trade-off] No code signing** → Acceptable for now; can be added as a separate Makefile target later.
