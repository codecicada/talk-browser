# Proposal

**TL;DR**
- New app icon: Talk-style speech bubble with a 2x2 gallery grid cut out.
- Ships as `app.svg` (white) and new `app-dark.svg` (black), one flat path each.
- A new `app-icon` spec, enforced by Vitest, keeps both files in step.

## Why

The current folder-with-Talk-ring icon reads as Files at the 16-20px app
menu size.

## What Changes

- Rewrite `talk_browser/img/app.svg`; add `talk_browser/img/app-dark.svg`.
- Add the first Vitest suite, checking both files against the spec.
- Anchor `js/` to `/js/` in `talk_browser/.gitignore`: it also ignored
  `tests/js/`, so no JS test could be committed.

## Capabilities

### New Capabilities
- `app-icon`: the app's navigation icon files and their constraints.

### Modified Capabilities

## Non-goals

- Other icons, theming, or the `info.xml` navigation entry.

## Impact

`talk_browser/img/`, `talk_browser/tests/js/`, `talk_browser/.gitignore`.
Packaging unchanged: the release archive ships all of `img/`.
