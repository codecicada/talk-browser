# Design

## Context

See proposal.md - Why. `talk_browser/tests/js/` holds only repository checks. The helpers under test are pure apart from two imports: `src/utils/url.js` calls `getRootUrl` from `@nextcloud/router`, and `src/api/talk.js` imports `@nextcloud/axios` and `@nextcloud/router` for its network helpers. Vitest 4.1.2 runs in a Node environment with globals.

## Decision 1: Restore `test-infrastructure` as a new capability

**Decision.** Add `test-infrastructure` as an ADDED delta, rewritten from the archived one to match today's runner. It keeps the JS requirements, adds `test:coverage`, the coverage gate and a `ConcurrencyLimiter` requirement. `ci-cd-pipeline` gets a MODIFIED delta because `test-js` now runs `npm run test:coverage`.

**Consequences.** `main` records what the JS suite must prove. The archived `vue.runtime.esm.js` scenario and the PHP requirements are not restored: the first no longer matches `vitest.config.js`, the second is PHP work outside this change.

**Alternatives.** *`skip_specs: true`:* leaves the archived promise unrecorded on `main`, which is how it got lost.

## Decision 2: Gate 100% coverage of `src/utils/**` in CI

**Decision.** Add `@vitest/coverage-v8` at the installed Vitest version (4.1.2). `vitest.config.js` sets `coverage.include: ['src/utils/**']`, a text reporter and thresholds of 100 for branches, functions, lines and statements. The `test-js` job runs `npm run test:coverage`; the job name stays.

**Consequences.**
- An untested branch in a helper fails `test-js`.
- `extractUrls` is fully tested but not gated, because `src/api/talk.js` also holds network code.
- `include` reports untested files too. An untested file with no conditionals shows 100% branches (0 of 0), so the line, function and statement thresholds are what make a new untested helper fail.

**Alternatives.**
- *Measure locally only:* the target erodes unnoticed.
- *Gate all of `src/`:* components and network code would need tests far outside this change.

## Decision 3: Mock the Nextcloud imports with `vi.mock`

**Decision.** `url.test.js` mocks `@nextcloud/router` with a `getRootUrl` spy. `extractUrls.test.js` mocks `@nextcloud/router` and `@nextcloud/axios`.

**Consequences.** No test touches `window` or the network, and the root URL is set per test.

**Alternatives.** *A jsdom environment with a fake `OC` global:* heavier, and still relies on library internals.

## Decision 4: Remove the dead origin check in `safeWebdavUrl`

**Decision.** Delete `if (!url.startsWith(root + '/remote.php/webdav/')) return ''`. The URL is built as `` `${root}/remote.php/webdav/${encoded}` `` from the same `root`, so the check is always true and its `return ''` cannot run.

**Consequences.** The 100% branch gate holds without ignore comments. Behaviour is unchanged: the traversal guard and per-segment encoding stay, and the doc comment now says why no segment can leave the root.

**Alternatives.**
- *`/* v8 ignore next */`:* keeps code that looks like a guard but guards nothing.
- *Lower the threshold:* hides real gaps in the other helpers.

## Known limitation

`extractUrls` strips a trailing `)`, so `https://en.wikipedia.org/wiki/Foo_(bar)` loses its `)`. The brief and the archived spec ask for this; the tests pin it.
