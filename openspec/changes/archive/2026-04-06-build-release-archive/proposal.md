## Why

The app is at version 1.0.11 with a complete feature set. There is no automated way to produce a distributable Nextcloud `.zip` archive — the release step is currently manual and undocumented, making it error-prone (wrong files included/excluded, stale JS build, mismatched version).

## What Changes

- Add a `make release` target (or equivalent script) that builds the JS, then packages exactly the right files into a versioned zip archive ready for distribution (Nextcloud App Store or manual install).
- The archive will be named `talk_browser-<version>.zip` and contain only the runtime files: `appinfo/`, `lib/`, `templates/`, `js/`, `css/`, `img/`, `l10n/`.
- Development/source files (`src/`, `node_modules/`, `translationfiles/`, `translationtool.phar`, `Makefile`, `package.json`, `package-lock.json`, `webpack.config.js`, `.eslintrc.js`, `.gitignore`) are excluded.

## Capabilities

### New Capabilities

- `release-archive`: Automated production release archive build — runs `npm run build`, then produces a correctly scoped `talk_browser-<version>.zip` from the `talk_browser/` directory.

### Modified Capabilities

<!-- none -->

## Impact

- `talk_browser/Makefile` — add `release` target
- `talk_browser/package.json` — optionally add a `release` npm script alias
- No runtime code changes; no PHP or Vue files affected
