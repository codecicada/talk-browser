## 1. Makefile changes

- [x] 1.1 Add `release` target to `talk_browser/Makefile` (depends on `build`, reads version from `package.json`, zips runtime dirs from parent directory)
- [x] 1.2 Update `help` target in `talk_browser/Makefile` to document `release`

## 2. Verification

- [x] 2.1 Run `make release` and confirm `talk_browser-<version>.zip` is created at project root
- [x] 2.2 Inspect archive with `unzip -l` and confirm only runtime dirs are included and no dev files are present
