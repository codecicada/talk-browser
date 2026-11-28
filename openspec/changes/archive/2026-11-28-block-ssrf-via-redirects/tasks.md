# Tasks

All commands run from `talk_browser/`. There is no local PHP, so run it through Docker:
- `COMPOSER` = `docker run --rm -u "$(id -u):$(id -g)" -v "$PWD":/app -w /app composer:2`
- `PHPUNIT` = `docker run --rm -u "$(id -u):$(id -g)" -v "$PWD":/app -w /app php:8.1-cli vendor/bin/phpunit`

## 1. Test harness

- [x] 1.1 Add `"OCA\\TalkContentBrowser\\": "lib/"` to `autoload-dev.psr-4` in `talk_browser/composer.json`, then run `COMPOSER install`. Verify: `PHPUNIT` passes the existing 23 tests.
  - tdd: no — scaffolding, no behaviour change
  - Acceptance: the suite is green and `vendor/` is not committed (already in `talk_browser/.gitignore`)
- [x] 1.2 In `talk_browser/tests/php/stubs.php`, delete the always-true `UrlValidator` stub. Add `OCP\Http\Client\IClientService`, `IClient` (`get(string $uri, array $options = []): IResponse`) and `IResponse` (`getBody()`, `getStatusCode(): int`, `getHeader(string $key): string`, `getHeaders(): array`), copied from NC 31. Verify: `PHPUNIT` is still green.
  - tdd: no — test seams only
  - Acceptance: `grep -n "return true; }" tests/php/stubs.php` prints nothing

## 2. Injectable DNS in `UrlValidator`

- [x] 2.1 Write `talk_browser/tests/php/Service/UrlValidatorTest.php` with a fake `DnsResolver`. Cases:
  - blocked: raw `127.0.0.1`, `10.0.0.1`, `172.16.0.1`, `192.168.1.1`, `169.254.169.254`, `0.0.0.0`, `[::1]`, `[fe80::1]`, `[fc00::1]`
  - allowed: raw `93.184.216.34`
  - rejected: `ftp://` and `file://` schemes, a URL with no host
  - hostnames: resolves to public (allowed), private (blocked), public and private mixed (blocked), nothing (blocked)

  Verify: `PHPUNIT --filter UrlValidatorTest` fails, because `DnsResolver` does not exist yet.
  - tdd: yes — locks the current validator behaviour before refactoring
  - Acceptance: every scenario of the `ssrf-protection` requirements "Private IP range rejection", "DNS-based hostname validation" and "Raw IP address validation" has a test
  - red: `PHPUNIT --filter UrlValidatorTest` → `Error: Class "OCA\TalkContentBrowser\Service\DnsResolver" not found`
- [x] 2.2 Create `talk_browser/lib/Service/DnsResolver.php` (`resolve(string $host): array`) by moving `UrlValidator::resolveHostname` into it unchanged. Inject it into `UrlValidator` through the constructor. Verify: `PHPUNIT --filter UrlValidatorTest` is green.
  - tdd: yes — 2.1 is the red
  - red: see 2.1 (green after: `OK (44 tests, 44 assertions)`)
  - Acceptance: `UrlValidator` has no `dns_get_record` or `gethostbyname` call left

## 3. `SafeHttpFetcher`

- [x] 3.1 Write `talk_browser/tests/php/Service/SafeHttpFetcherTest.php` with a mocked `IClientService`/`IClient` and the real `UrlValidator` over a fake resolver. Cases:
  - a `302` to `http://127.0.0.1/` fails, and `IClient::get` is never called with it
  - a relative `Location: /next` is resolved against the issuing URL, then requested
  - a public-to-public redirect is followed
  - 6 redirects fail
  - a `404`, a `3xx` with no `Location`, and a thrown exception all fail
  - `contentType` comes from the final response when hop 1 says `image/png`
  - on a 6 MiB `php://memory` body with `maxBytes` = 5 MiB, `exceeded` is true and bytes pulled from the stream ≤ 5 MiB + 8 KiB
  - every request passes `allow_redirects => false`, `http_errors => false`, `stream => true`

  Verify: `PHPUNIT --filter SafeHttpFetcherTest` fails, because the class does not exist yet.
  - tdd: yes — the redirect and cap rules are the security fix
  - Acceptance: one test for each `ssrf-protection` scenario under "Validation applies to every redirect target"
  - red: `PHPUNIT --filter SafeHttpFetcherTest` → `Error: Class "OCA\TalkContentBrowser\Service\SafeHttpFetcher" not found`
- [x] 3.2 Implement `talk_browser/lib/Service/SafeHttpFetcher.php` as in design Decision 1. It returns `{body, contentType, exceeded}`, or `null` on failure. Verify: `PHPUNIT --filter SafeHttpFetcherTest` is green.
  - tdd: yes — 3.1 is the red
  - red: see 3.1 (green after: `OK (62 tests, 86 assertions)`)
  - Acceptance: no more than 5 redirects followed, and `UrlValidator` is called before every request

## 4. Controllers use the fetcher

- [x] 4.1 Write `talk_browser/tests/php/Controller/OgImageProxyTest.php`. It builds `OgImageController` with a fake `IAppDataFactory`, a mocked `IClientService` and the real fetcher and validator, then calls `proxy()`. Cases, all with status checks:
  - the page redirects to `127.0.0.1`: 204
  - `og:image` redirects to `10.0.0.5`: 204
  - SVG behind a redirect declaring `image/png`: 204
  - a 6 MiB PNG: 204
  - an exactly 5 MiB PNG: 200 with CSP, nosniff and Content-Disposition
  - `og:image` only after 2 MiB of HTML: 204

  Verify: `PHPUNIT --filter OgImageProxyTest` fails against the current controller.
  - tdd: yes — proves the endpoint, not just the service
  - Acceptance: covers the new `og-image-response-hardening` scenarios and the image-proxy redirect scenarios
  - red: `PHPUNIT --filter OgImageProxyTest` → `8 failures`, e.g. `testPageRedirectToLoopbackIsBlocked: Failed asserting that two arrays are identical` (the controller bypassed the injected client)
- [x] 4.2 Change `talk_browser/lib/Controller/OgImageController.php`: inject `SafeHttpFetcher`. Rewrite `fetchUrl` (2 MiB prefix) and `fetchImage` (reject when `exceeded`, MIME from `contentType`, keep the `image/` and `image/svg` checks) on top of it. Delete the `stream_context_create` code. Verify: `PHPUNIT --filter OgImage` is green.
  - tdd: yes — 4.1 is the red
  - red: see 4.1 (green after: `OK (70 tests, 110 assertions)`)
  - Acceptance: the Twitter rewrite and User-Agent logic are unchanged
- [x] 4.3 Write `talk_browser/tests/php/Controller/OgMetaProxyTest.php` with the same wiring. Cases:
  - a redirect to `169.254.169.254` gives `{"title":null,"description":null}`
  - 3 MiB of HTML with `og:title` in the first 1 MiB gives that title, with ≤ 2 MiB + 8 KiB read

  Verify: `PHPUNIT --filter OgMetaProxyTest` fails against the current controller.
  - tdd: yes — proves the meta endpoint
  - Acceptance: covers the meta-proxy redirect scenario and "Page HTML read is bounded"
  - red: `PHPUNIT --filter OgMetaProxyTest` → `3 failures`, e.g. `testLargePageIsReadOnlyUpToLimit: Failed asserting that null is identical to 'Early title'`
- [x] 4.4 Change `talk_browser/lib/Controller/OgMetaController.php`: inject `SafeHttpFetcher` and rewrite `fetchUrl` on top of it, with the 2 MiB prefix. Delete the `stream_context_create` code. Verify: `PHPUNIT --filter OgMeta` is green.
  - tdd: yes — 4.3 is the red
  - red: see 4.3 (green after: `OK (73 tests, 118 assertions)`)
  - Acceptance: `grep -rn "file_get_contents\|stream_context_create" lib/` prints nothing

## 5. Integration checks

- [x] 5.1 Run the whole suite on both CI PHP versions: `PHPUNIT`, then the same command with `php:8.4-cli`. Then run `npm run lint`.
  - tdd: no — integration run
  - Acceptance: all three are green
  - result: PHP 8.1 `OK (73 tests, 118 assertions)`, PHP 8.4 `OK (73 tests, 118 assertions)`, `npm run lint` exit 0, `npm test` 17 passed
- [x] 5.2 Smoke test on the repo's `docker-compose.yml` Nextcloud with this build synced:
  - `/apps/talk_browser/api/og-meta?url=https://example.com/` returns a title
  - a URL that redirects to `http://127.0.0.1/` returns nulls
  - repeat both with `occ config:system:set allow_local_remote_servers --value=true --type=boolean`, then reset that setting

  - tdd: no — exercises the real `IClientService`, which the stubs cannot
  - Acceptance: results recorded in the PR description; no host details from production
  - result (NC 31.0.14 dev stack): public page gives a title; redirect to `127.0.0.1` gives nulls (meta) and 204 (image), both with the default setting and with `allow_local_remote_servers=true`; public-to-public redirect is followed; `127.0.0.1` inside the container serves a live page, so the block is the app's check; setting deleted afterwards

## Workflow follow-up

- Open the PR and verify CI green against the head SHA by name.
- Archive the change, then verify the applied deltas in `openspec/specs/ssrf-protection` and `openspec/specs/og-image-response-hardening`.
- Merge only on explicit request.
