# Proposal

**TL;DR**
- The promised JS unit tests for the URL, sort and extraction helpers were never committed.
- Add them, plus tests for `ConcurrencyLimiter`.
- Gate CI on 100% coverage (branches first) of `src/utils/**`.

## Why

`2026-04-06-add-test-infrastructure` is archived as done, but no test touches `src/`. These helpers guard every `href`, `window.open` and WebDAV URL built from Talk data. Its `test-infrastructure` spec never reached `openspec/specs/`.

## What Changes

- Unit tests in `talk_browser/tests/js/` for `safeUrl`, `safeWebdavUrl`, `safeFileId`, `sortItems`, `extractUrls` and `ConcurrencyLimiter`.
- `test:coverage` script; the `test-js` CI job runs it.
- Dead origin check in `safeWebdavUrl` removed.

## Capabilities

### New Capabilities
- `test-infrastructure`: JS runner, scripts, helper coverage, CI gate.

### Modified Capabilities
- `ci-cd-pipeline`: `test-js` runs `test:coverage`.

## Non-goals

- Component, e2e and PHP tests; coverage of network code in `src/api/talk.js`.

## Impact

`talk_browser/tests/js/`, `vitest.config.js`, `package.json`, `package-lock.json`, `src/utils/url.js`, `.github/workflows/ci.yml`.
