## Context

The Talk Browser app includes a server-side OG image proxy (`OgImageController`) that fetches external images on behalf of the frontend to satisfy Nextcloud's CSP `img-src 'self'` restriction. The `imageResponse()` method at line 348 constructs a `DataDisplayResponse` with only `Content-Type` (from the remote server) and `Cache-Control` headers.

The `fetchImage()` method (line 224) validates that the MIME type starts with `image/` but does not exclude scriptable image types like `image/svg+xml`. SVG files can contain embedded `<script>` tags and event handlers. When served from the Nextcloud origin without a restrictive CSP, the browser will execute any embedded JavaScript in the Nextcloud session context.

The existing SSRF protection (from the `fix-ssrf-vulnerability` change) prevents requests to internal networks, but does not address the content of responses from legitimate external servers.

## Goals / Non-Goals

**Goals:**
- Prevent XSS via malicious SVG or other scriptable content served through the OG image proxy
- Prevent MIME-sniffing attacks that could reinterpret image bytes as executable content
- Ensure proxied image responses cannot load external resources or execute scripts, even if the content type is misidentified
- Keep changes minimal and focused on the `imageResponse()` and `fetchImage()` methods

**Non-Goals:**
- Rewriting the image to strip metadata or re-encode (too complex, unnecessary for OG thumbnails)
- Adding CSP headers to other endpoints (separate concern)
- Content-type validation via magic bytes / `finfo` (defense-in-depth improvement, but not required when SVGs are blocked and CSP is set)
- Modifying `OgMetaController` (returns JSON, not binary image data — different threat model)

## Decisions

### 1. Add `Content-Security-Policy: default-src 'none'` to image responses

**Decision:** Set `Content-Security-Policy: default-src 'none'` on every response from `imageResponse()`.

**Rationale:** This is the most critical header. With `default-src 'none'`, even if an SVG somehow reaches the browser, the browser will block all script execution, style loading, image loading, and every other resource type within that response context. This is defense-in-depth — it protects even against bypasses of the SVG content-type block.

**Alternative considered:** Using `Content-Security-Policy: script-src 'none'` — rejected because `default-src 'none'` is more restrictive and covers edge cases like `object-src`, `frame-src`, etc.

### 2. Add `X-Content-Type-Options: nosniff`

**Decision:** Set `X-Content-Type-Options: nosniff` on every image response.

**Rationale:** Without this header, browsers may MIME-sniff response content and decide it is `text/html` instead of `image/jpeg`, potentially executing embedded scripts. The `nosniff` header forces the browser to respect the declared `Content-Type`, closing this attack vector.

### 3. Add `Content-Disposition: inline; filename="og-image"`

**Decision:** Set `Content-Disposition: inline; filename="og-image"` on every image response.

**Rationale:** The `inline` disposition confirms the content should render inline (expected for `<img>` tags). The generic `filename` prevents the original remote filename from leaking through. This is a minor hardening measure that also improves behavior if a user navigates directly to the proxy URL.

**Alternative considered:** Using `attachment` disposition — rejected because it would force a download dialog, breaking `<img>` tag rendering.

### 4. Block `image/svg+xml` in `fetchImage()`

**Decision:** Add `image/svg+xml` to the rejection list in `fetchImage()`, alongside the existing non-`image/` rejection. Return `[null, null]` if the remote claims SVG content type.

**Rationale:** SVG is inherently scriptable — it can contain `<script>` tags, `onload` event handlers, `<foreignObject>` with HTML, and external resource references. While the CSP header provides defense-in-depth, rejecting SVGs at the fetch stage eliminates the risk entirely. OG images are virtually never SVGs in practice (they are JPEG/PNG/WebP).

**Alternative considered:** Allowing SVGs but relying solely on CSP — rejected because defense-in-depth is preferable for a security fix, and dropping SVGs has zero practical impact on OG image functionality.

## Risks / Trade-offs

- **[Legitimate SVG OG images blocked]** Some sites might theoretically use SVG for their `og:image`. → Mitigation: This is extremely rare in practice. Major platforms (Twitter, Facebook, LinkedIn) do not support SVG OG images. The trade-off is acceptable.
- **[CSP header might conflict with Nextcloud's global CSP]** Nextcloud sets its own CSP headers on responses. → Mitigation: The `DataDisplayResponse` headers are set directly on the response object and will be sent as-is. The per-response CSP does not conflict with Nextcloud's middleware CSP because they apply to different response contexts.
- **[Headers alone don't prevent all attacks]** A determined attacker could craft content that exploits browser bugs. → Mitigation: The combination of SVG blocking + CSP + nosniff + Content-Disposition is the industry-standard defense for user-content proxies. Further hardening (magic byte validation, re-encoding) is out of scope.
