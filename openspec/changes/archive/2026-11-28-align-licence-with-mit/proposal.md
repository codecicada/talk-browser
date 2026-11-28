# Proposal

**TL;DR**
- `LICENSE` is MIT, but `info.xml`, the Settings → About panel and the
  `settings-modal` spec all say `AGPL-3.0-or-later`.
- Set all three to `MIT`.
- A Vitest check keeps `LICENSE`, `info.xml` and `PageController.php` in step.

## Why

The app declares a different licence from the one it ships under. Nextcloud
shows the `info.xml` value on the Apps page, and the About panel repeats a
hardcoded copy, so users see the wrong licence in two places.

## What Changes

- `talk_browser/appinfo/info.xml`: `<licence>MIT</licence>`.
- `talk_browser/lib/Controller/PageController.php`: `app-licence` initial state `MIT`.
- New `talk_browser/tests/js/licence.test.js`.

## Capabilities

### New Capabilities

### Modified Capabilities
- `settings-modal`: About shows `MIT` and must match `LICENSE`.

## Non-goals

- Relicensing the code, or editing `LICENSE`.
- The `info.xml` repository URL mismatch.

## Impact

`info.xml`, `PageController.php`, `tests/js/`. No frontend change.
