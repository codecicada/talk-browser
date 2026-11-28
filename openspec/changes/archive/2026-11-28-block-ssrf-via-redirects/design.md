# Design

## Context

See proposal.md - Why. Three methods fetch remote content with `file_get_contents` and `follow_location => 1`: `OgImageController::fetchUrl`, `OgImageController::fetchImage` and `OgMetaController::fetchUrl`. `UrlValidator` checks only the URL it is handed. The MIME type comes from `$http_response_header`, which holds every hop's headers. Bodies are size-checked after a full read. The PHP tests replace `UrlValidator` with an always-true stub, so the SSRF path has no coverage.

## Decision 1: One fetch service on `IClientService`, redirects followed by the app

**Decision.** Add `lib/Service/SafeHttpFetcher.php`, autowired with `OCP\Http\Client\IClientService` and `UrlValidator`. All three call sites use it. Each request sets:
- `allow_redirects => false`
- `http_errors => false`
- `stream => true`
- `timeout => 10`
- the caller's headers

The service loops up to 5 redirects. On each `3xx`, it resolves `Location` against the current URL, runs `UrlValidator::validateExternalUrl` on it, and only then requests it. A `2xx` ends the loop. Anything else, a missing `Location`, a failed validation, a sixth redirect or any thrown exception returns failure.

It returns the final response's `Content-Type` header and the body, read from the stream up to `maxBytes + 1` bytes, plus an `exceeded` flag. Callers decide what an overflow means:
- The image path rejects it (5 MiB).
- The HTML paths keep the 2 MiB prefix.

**Consequences.**
- Our check runs on every hop whatever `allow_local_remote_servers` is.
- When local addresses are disallowed (the default), Nextcloud's `preventLocalAddress` and `DnsPinMiddleware` also run on each hop. Verified in NC 31: `Client::get` calls `preventLocalAddress` per request. Passing `allow_redirects` replaces Nextcloud's own `on_redirect` hook through `array_merge`, which is fine because we follow redirects ourselves.
- The MIME type comes from the final response only.
- Memory per request is bounded.
- The controllers lose their stream-context code. The Twitter-to-fxtwitter rewrite and the User-Agent choice stay in the controllers.

**Alternatives.**
- *`IClientService` with its own redirect handling (option A):* simpler, but protection disappears when an admin sets `allow_local_remote_servers => true`. Rejected by the user in explore.
- *Keep `file_get_contents` with `follow_location => 0` and loop manually:* no DNS pinning, and not mockable without wrapping PHP stream functions.
- *Guzzle directly:* `IClientService` is the supported OCP API and already ships Guzzle.

## Decision 2: Injectable DNS resolution in `UrlValidator`

**Decision.** Move `resolveHostname` into `lib/Service/DnsResolver.php`, with a public `resolve(string $host): array` method. `UrlValidator` receives it through its constructor; autowiring resolves it by type.

**Consequences.** Unit tests feed fixed IP lists (public, private, mixed, empty) with no network. The behaviour itself does not change.

**Alternatives.** A protected method overridden in a test subclass: it works, but it tests a subclass, not the class that ships.

## Decision 3: Test seams in the PHP test harness

**Decision.**
- Add `OCA\TalkContentBrowser\` => `lib/` to `autoload-dev` in `composer.json`, so the real `UrlValidator`, `DnsResolver` and `SafeHttpFetcher` load in tests.
- Delete the always-true `UrlValidator` stub from `tests/php/stubs.php`.
- Add `OCP\Http\Client\IClientService`, `IClient` and `IResponse` interface stubs, with signatures copied from NC 31 `lib/public/Http/Client/`.
- Tests use a scripted fake client (`tests/php/Support/FakeHttp.php`) that records every URL requested. Response bodies come from a counting stream wrapper (`tests/php/Support/CountingStream.php`), which measures the bytes actually pulled. PHP keeps an 8 KiB read-ahead buffer on userspace streams, so the measured bound is the limit + 1 byte + 8 KiB.

**Consequences.** `proxy()` runs end to end in PHPUnit for both controllers. Existing reflection-based tests are not affected; they bypass the constructor.

**Alternatives.** Booting a real Nextcloud in CI: slow, and covered instead by one manual smoke check (tasks 5.x).

## Risks / Trade-offs

- [Interface stubs drift from real OCP] → Signatures copied from NC 31. A smoke check on the `docker-compose.yml` Nextcloud exercises the real `IClientService`.
- [DNS rebinding remains possible when `allow_local_remote_servers => true`, since there is no pinning then] → Accepted. Without pinning there is a gap between our check and the connection. That configuration already opts out of Nextcloud's own protection.
- [`IClient` exception types differ across NC 29–34] → Catch `\Throwable` around each request and treat it as failure.
- [No local PHP] → Run tests with `docker run --rm -v "$PWD":/app -w /app php:8.1-cli vendor/bin/phpunit` after `composer:2 install`.

## Migration Plan

No data or config migration. Ship in the next release. To roll back, reinstall the previous release archive. The cache format does not change.
