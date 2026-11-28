# Proposal

**TL;DR**
- OG proxies follow redirects unvalidated: a public URL can reach private addresses.
- Image MIME comes from the first hop (SVG slips through); size is checked after full download.
- Validate every hop, use the final MIME, stop reading at the cap.

## Why

The `ssrf-protection` guarantee holds only for the first URL. Any redirect bypasses it.

## What Changes

- Every redirect target is validated before it is fetched, independent of Nextcloud's `allow_local_remote_servers`.
- The SVG check uses the final response's Content-Type.
- Response bodies are read only up to their limit.
- Tests prove each point.

## Capabilities

### New Capabilities

### Modified Capabilities
- `ssrf-protection`: redirect targets are validated.
- `og-image-response-hardening`: final-response MIME; bounded body reads.

## Non-goals

- JS unit test backfill; composable race bugs.

## Impact

`lib/Controller/OgImageController.php`, `lib/Controller/OgMetaController.php`, new fetch service in `lib/Service/`, `tests/php/`.
