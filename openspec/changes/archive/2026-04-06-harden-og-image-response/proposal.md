## Why

The `OgImageController::imageResponse()` method (line 348) returns externally-fetched binary data with the remote server's claimed `Content-Type` but does not set any security headers. A malicious remote could return an SVG with embedded JavaScript, which the browser would execute in the Nextcloud origin context — enabling XSS. The response also lacks `X-Content-Type-Options: nosniff` (allowing MIME-sniffing attacks) and `Content-Disposition` (allowing inline rendering of dangerous content types).

## What Changes

- Add `Content-Security-Policy: default-src 'none'` header to all proxied image responses, preventing any embedded script execution (critical for SVG payloads)
- Add `X-Content-Type-Options: nosniff` header to prevent browsers from MIME-sniffing the response into an executable type
- Add `Content-Disposition: inline; filename="og-image"` header to explicitly control rendering behavior and prevent download-prompt ambiguity
- Reject `image/svg+xml` content type entirely from the `fetchImage()` method since SVGs are inherently scriptable and the proxy only needs to serve raster images (JPEG, PNG, GIF, WebP)

## Capabilities

### New Capabilities
- `og-image-response-hardening`: Security headers and content-type restrictions on proxied OG image responses to prevent XSS and MIME-sniffing attacks

### Modified Capabilities

## Impact

- `lib/Controller/OgImageController.php` — `imageResponse()` method gains three security headers; `fetchImage()` method gains SVG content-type rejection
- No frontend changes required
- No API contract changes (same endpoint, same success/error behavior; new headers are transparent to the frontend `<img>` tag)
- No dependency changes (uses existing Nextcloud `DataDisplayResponse` header API)
