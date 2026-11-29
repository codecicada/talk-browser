# Proposal

**TL;DR**
- `safeWebdavUrl` keeps empty path segments, so `'/a'` gives `.../webdav//a`.
- Trim leading and trailing slashes; reject an inner empty segment like the dot-segment guard.
- Test `'/a'`, `'a/'`, `'a//b'` and `'/'` first, under the 100% `src/utils/**` gate.

## Why

Some proxies reject or reroute a double slash. Talk paths are normally relative, so this is a robustness gap, not a bug users hit today.

## What Changes

- `safeWebdavUrl` trims leading and trailing `/`, returns `''` for a slash-only path and for any inner empty segment.
- Tests in the `safeWebdavUrl` block of `talk_browser/tests/js/url.test.js`.

## Capabilities

### Modified Capabilities
- `test-infrastructure`: "safeWebdavUrl test coverage" covers empty segments.

## Non-goals

- Normalising `'a//b'` to `a/b`; changing `AudioList.vue` or `MediaGallery.vue`.

## Impact

`talk_browser/src/utils/url.js`, `talk_browser/tests/js/url.test.js`.
