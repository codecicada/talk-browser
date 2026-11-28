## Context

Talk Browser is a Nextcloud app with a Vue 2.7 frontend (bundled via `@nextcloud/webpack-vue-config`) and a PHP backend using the Nextcloud AppFramework. The codebase currently has zero automated tests and no test runner configuration. The frontend has several pure-function utilities that enforce security invariants (`safeUrl`, `safeWebdavUrl`, `safeFileId`) and data-processing correctness (`sortItems`, `extractUrls`). The PHP backend contains controllers with regex-based OG meta extraction, URL resolution logic, and cache TTL behavior — all of which are fragile without regression coverage.

The project uses Node >= 20, Vue 2.7 with `vue-demi` aliasing, and webpack. PHP uses Nextcloud's AppFramework with typed controllers and PHP 8.1+ features.

## Goals / Non-Goals

**Goals:**
- Establish Vitest as the frontend test runner with a config that coexists with the existing webpack build.
- Establish PHPUnit as the backend test runner with a config suitable for Nextcloud app unit testing.
- Achieve initial test coverage for the highest-risk pure functions on both JS and PHP sides.
- Create a directory layout (`tests/js/`, `tests/php/`) that scales naturally as coverage expands.
- Provide `npm test` and `vendor/bin/phpunit` as CI-invocable entry points.

**Non-Goals:**
- Integration or E2E testing (Cypress, Playwright, etc.) — deferred to a future change.
- Component-level Vue tests with DOM rendering — deferred until the pure-function foundation is solid.
- CI pipeline configuration (GitHub Actions / Drone / etc.) — the scripts are CI-ready but pipeline setup is separate.
- Achieving any specific code coverage percentage target.
- Testing composables (`useSharedItems`, `useConversations`) — these require mocking the Nextcloud API layer and Vue reactivity, which is higher-effort and lower immediate ROI than pure-function tests.

## Decisions

### D1: Vitest over Jest for frontend tests

**Decision**: Use Vitest as the JS test runner.

**Rationale**: Vitest understands ESM natively and shares Vite's transform pipeline, which resolves `@nextcloud/*` imports more cleanly than Jest's CJS-first module resolution. It has first-class `vi.mock()` support, fast HMR-based watch mode, and is the direction the broader Nextcloud ecosystem is moving. Jest would require extra `transformIgnorePatterns` configuration for every `@nextcloud/*` package that ships ESM.

**Alternative considered**: Jest — more established but increasingly painful with ESM-heavy dependency trees. The `@nextcloud/webpack-vue-config` project doesn't ship a Jest preset, so either way we'd write our own config.

### D2: Mock `@nextcloud/router` at module level in Vitest

**Decision**: Use `vi.mock('@nextcloud/router')` to stub `getRootUrl()` in tests for `safeWebdavUrl`.

**Rationale**: `@nextcloud/router` depends on Nextcloud server globals that don't exist in a test environment. Mocking at the module level is simpler and more reliable than trying to set up a fake DOM with `__webpack_public_path__` and `OC.webroot`.

### D3: Test PHP controllers by extracting testable methods, not by instantiating full controllers

**Decision**: Test the OG extraction regex, URL resolution, and cache TTL logic by calling the relevant private methods via reflection, or by extracting them into standalone helper classes if reflection proves too brittle.

**Rationale**: Instantiating `OgMetaController` / `OgImageController` requires `IRequest` and `IAppDataFactory` from the Nextcloud server container, which is heavyweight for unit tests. The high-value logic lives in the private helper methods (`extractOgField`, `extractHtmlTitle`, `resolveUrl`, `readCache` TTL checks). Using reflection to test these keeps the production code unchanged while still validating the regex and logic.

**Alternative considered**: Creating a full Nextcloud test bootstrap with `ServerContainer` — too complex for initial test infrastructure and couples tests to the server environment.

### D4: Test directory layout

**Decision**: Place tests in `talk_browser/tests/js/` and `talk_browser/tests/php/` with mirrored source structure.

**Rationale**: Keeps tests co-located with the app root (where `package.json` and `composer.json` live), separate from source code, and follows the convention used by other Nextcloud apps.

### D5: PHPUnit version

**Decision**: Use PHPUnit 10.x (`^10.5`) via Composer dev dependency.

**Rationale**: PHPUnit 10 requires PHP 8.1+, which aligns with the app's use of PHP 8.1+ features (enums, readonly properties, first-class callable syntax). PHPUnit 11 requires PHP 8.2+ which may not be available on all target Nextcloud deployments.

## Risks / Trade-offs

- **[Risk] Vitest + Vue 2.7 compatibility** — Vitest is optimized for Vue 3. Vue 2.7 works fine for pure-function tests but component tests would need `@vue/test-utils@1`. → Mitigation: This change only targets pure functions; Vue component testing is deferred.

- **[Risk] Reflection-based PHP tests are fragile** — Testing private methods via reflection couples tests to internal method signatures. → Mitigation: The methods being tested (`extractOgField`, `resolveUrl`) are stable utility-style methods unlikely to change signature. If they do change, the tests serve as a reminder to verify the new behavior.

- **[Risk] `@nextcloud/*` package resolution in Vitest** — Some `@nextcloud` packages may have import paths that Vitest can't resolve without aliases. → Mitigation: The `vitest.config.js` will include the same resolve aliases as `webpack.config.js` (vue, vue-demi) and mock `@nextcloud/router`.

- **[Trade-off] No coverage enforcement** — We don't set a minimum coverage threshold. → Rationale: Coverage gates on a zero-test codebase would either be trivially low (useless) or block PRs unnecessarily. Coverage can be introduced incrementally.
