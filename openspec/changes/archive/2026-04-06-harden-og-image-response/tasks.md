## 1. Block SVG Content Type in fetchImage()

- [x] 1.1 In `OgImageController::fetchImage()`, add a check after the MIME type is derived (after line 264) to reject `image/svg+xml` — return `[null, null]` if the MIME starts with `image/svg`
- [x] 1.2 Verify the rejection handles charset parameters (e.g. `image/svg+xml; charset=utf-8`) — the existing `explode(';', ...)` parsing at line 257 already strips parameters, so confirm the check works on the base type

## 2. Add Security Headers to imageResponse()

- [x] 2.1 Add `Content-Security-Policy: default-src 'none'` to the headers array in `imageResponse()` at line 352
- [x] 2.2 Add `X-Content-Type-Options: nosniff` to the headers array in `imageResponse()`
- [x] 2.3 Add `Content-Disposition: inline; filename="og-image"` to the headers array in `imageResponse()`

## 3. Verification

- [x] 3.1 Manually test that a proxied JPEG/PNG/WebP image is served with all three new headers (`Content-Security-Policy`, `X-Content-Type-Options`, `Content-Disposition`)
- [x] 3.2 Manually test that a URL whose OG image is an SVG returns HTTP 204 No Content
- [x] 3.3 Manually test that cached images (second request for the same URL) also include all three security headers
- [x] 3.4 Run `npm run lint` to confirm no frontend regressions

## 4. QA Testing

- [x] 4.1 Build the app (`npm run build`) and sync to the Docker container (`./sync-app.sh`)
- [x] 4.2 Open the Links tab and verify OG images display correctly for normal links
- [x] 4.3 Inspect response headers in DevTools for a proxied OG image and verify CSP, X-Content-Type-Options, and Content-Disposition headers are present
- [x] 4.4 Verify that a URL pointing to an SVG image is rejected (returns 204)

## 5. Version Bump

- [x] 5.1 Bump the patch version in `appinfo/info.xml` (security/bugfix warrants a patch bump)
- [x] 5.2 Ensure `package.json` version matches `appinfo/info.xml`
