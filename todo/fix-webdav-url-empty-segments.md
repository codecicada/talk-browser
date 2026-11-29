---
slug: fix-webdav-url-empty-segments
title: Stop safeWebdavUrl building paths with a double slash
created: 2026-11-28
source: test batch of 2026-11-28; found by restore-js-unit-tests (PR #13), checked in source on main after PR #13 merged
---

## Why

`safeWebdavUrl` in `talk_browser/src/utils/url.js:46-53` splits the file path
on `/`, encodes each segment and joins them again (lines 48-51), then appends
the result to `${getRootUrl()}/remote.php/webdav/` (line 52). It never drops empty
segments, so:

- `safeWebdavUrl('/a')` returns `/remote.php/webdav//a`
- `safeWebdavUrl('a//b')` returns `/remote.php/webdav/a//b`
- `safeWebdavUrl('a/')` returns `/remote.php/webdav/a/`

Talk's `messageParameters.file.path` is normally relative (`Talk/photo.jpg`),
so this is a robustness gap rather than a bug users hit today. The callers are
the audio player (`talk_browser/src/components/AudioList.vue:138`) and the
media gallery (`talk_browser/src/components/MediaGallery.vue:210`). Most
WebDAV servers fold a double slash, but some proxies reject or reroute it.

## What

- Drop empty segments before encoding, or trim leading and trailing slashes
  and reject an inner empty segment, matching the existing traversal guard
  (line 50).
- Return `''` for a path that is only slashes.
- Tests in the `safeWebdavUrl` block of `talk_browser/tests/js/url.test.js`
  (line 38): `'/a'`, `'a//b'`, `'a/'` and `'/'`. The coverage gate in
  `talk_browser/vitest.config.js` (100% on `src/utils/**`) keeps them in force.

## Open questions

- Normalise (`'a//b'` -> `a/b`) or reject (`''`)? Normalising keeps a link
  working; rejecting matches how the function treats `..` and `.`.
- Small enough to fold into another change that touches `src/utils/url.js`,
  if one opens first.
