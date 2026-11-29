# Design

## Context

See proposal.md - Why. `safeWebdavUrl` in `talk_browser/src/utils/url.js` splits the path on `/`, rejects `.` and `..` segments, encodes each segment and appends the join to `${getRootUrl()}/remote.php/webdav/`. An empty segment passes through, so a leading, trailing or doubled `/` reaches the URL. Callers are `AudioList.vue` and `MediaGallery.vue`; both treat `''` as "no URL".

## Decision 1: Trim the ends, reject an inner empty segment

**Decision.** Strip leading and trailing `/` before splitting. Return `''` if the trimmed path is empty (slash-only input) or if any segment is empty (`'a//b'`), in the same check as the dot-segment guard.

**Consequences.**
- `'/a'` and `'a/'` give `.../webdav/a`; `'a//b'`, `'/'` and `'//'` give `''`.
- A URL never holds `//` after `webdav/`.
- Relative paths, the normal Talk case, are unchanged.

**Alternatives.**
- *Drop every empty segment (`'a//b'` to `a/b`):* keeps a link working, but silently rewrites a malformed path, unlike how `.` and `..` are treated.
- *Reject any leading or trailing `/`:* breaks absolute-looking paths that name a valid file.
