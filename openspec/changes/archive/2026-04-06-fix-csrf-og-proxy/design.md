## Context

The Talk Browser app provides two server-side proxy endpoints for OpenGraph data:

1. **`OgImageController::proxy`** (`/apps/talk_browser/api/og-image?url=...`) — fetches and caches remote OG images, returns binary image data.
2. **`OgMetaController::proxy`** (`/apps/talk_browser/api/og-meta?url=...`) — fetches and caches remote OG title/description, returns JSON.

Both endpoints currently have `#[NoCSRFRequired]`, which disables Nextcloud's CSRF token validation. Since these endpoints make outbound HTTP requests to user-supplied URLs, an attacker can exploit this via cross-origin requests (e.g., `<img src="...">` or `fetch()` from a malicious page) to perform SSRF attacks using the victim's authenticated session.

The frontend uses `@nextcloud/axios` for the meta endpoint (which automatically sends CSRF tokens), but uses a direct `<img :src="ogProxyUrl(...)">` for the image endpoint (which cannot send CSRF headers).

## Goals / Non-Goals

**Goals:**
- Remove `#[NoCSRFRequired]` from both OG proxy endpoints so CSRF validation is enforced.
- Update the frontend to load OG images via XHR (blob URLs) so the CSRF token is sent with image requests.
- Maintain the same user-visible behavior: lazy-loaded thumbnails with error fallback.
- Properly revoke blob URLs to prevent memory leaks.

**Non-Goals:**
- Implementing additional SSRF protections (e.g., URL allowlisting, private IP blocking). These are valuable but are a separate concern.
- Changing the caching strategy or cache key format for OG data.
- Modifying the OG meta endpoint's frontend usage (it already works correctly with CSRF via `@nextcloud/axios`).

## Decisions

### 1. XHR blob fetch for OG images (chosen) vs. keeping `#[NoCSRFRequired]` with other mitigations

**Decision**: Fetch OG images via XHR using `@nextcloud/axios`, convert the response to a blob URL, and set that as the `<img>` src.

**Rationale**: This approach enables full CSRF protection on both endpoints with a consistent security model. The alternative — keeping `#[NoCSRFRequired]` on the image endpoint and adding `SameSite=Strict` cookies or Referer checks — would be fragile and browser-dependent.

**Alternatives considered**:
- *Signed URLs*: Server generates a time-limited HMAC token in the image URL. Adds backend complexity and cache-busting concerns.
- *Keep `NoCSRFRequired` + Referer validation*: Referer headers can be spoofed or absent; not a reliable CSRF mitigation.

### 2. Blob URL lifecycle management

**Decision**: Create blob URLs in a component-level map. Revoke them in `beforeDestroy` and when items leave the filtered list.

**Rationale**: Blob URLs hold references to in-memory data. Without revocation, long-lived pages accumulate memory. The component lifecycle hook is the natural cleanup point.

### 3. New `fetchOgImage()` function in `talk.js`

**Decision**: Add a dedicated API function `fetchOgImage(url)` that returns a blob URL string, using `axios.get` with `responseType: 'blob'`.

**Rationale**: Keeps the API layer consistent — all OG proxy calls go through `talk.js` and benefit from `@nextcloud/axios` CSRF handling. The component stays focused on rendering.

## Risks / Trade-offs

- **[Slightly delayed image rendering]** → XHR fetch adds one extra step vs. direct `<img src>`. Mitigated by the existing server-side cache and the fact that images were already loaded asynchronously.
- **[Memory from blob URLs]** → If cleanup is missed, blob URLs leak memory. Mitigated by explicit revocation in `beforeDestroy` and on filtered-list changes.
- **[Browser compatibility]** → `URL.createObjectURL` / `URL.revokeObjectURL` are supported in all modern browsers and all Nextcloud-supported browsers.
