## ADDED Requirements

### Requirement: CSRF protection on OG meta endpoint
The `OgMetaController::proxy` endpoint SHALL enforce CSRF token validation. The `#[NoCSRFRequired]` attribute MUST be removed from the `proxy()` method.

#### Scenario: Valid CSRF token on meta request
- **WHEN** the frontend calls `/apps/talk_browser/api/og-meta?url=...` with a valid CSRF request token header (via `@nextcloud/axios`)
- **THEN** the server processes the request and returns OG metadata as JSON

#### Scenario: Missing CSRF token on meta request
- **WHEN** an external page triggers a request to `/apps/talk_browser/api/og-meta?url=...` without a valid CSRF token
- **THEN** the server rejects the request with an HTTP 401 or CSRF error response

### Requirement: CSRF protection on OG image endpoint
The `OgImageController::proxy` endpoint SHALL enforce CSRF token validation. The `#[NoCSRFRequired]` attribute MUST be removed from the `proxy()` method.

#### Scenario: Valid CSRF token on image request
- **WHEN** the frontend fetches `/apps/talk_browser/api/og-image?url=...` via XHR with a valid CSRF request token header
- **THEN** the server processes the request and returns the proxied image data

#### Scenario: Missing CSRF token on image request
- **WHEN** an external page embeds `<img src="/apps/talk_browser/api/og-image?url=...">` (no CSRF token header)
- **THEN** the server rejects the request with an HTTP 401 or CSRF error response

### Requirement: Frontend loads OG images via XHR blob fetch
The `LinkList.vue` component SHALL fetch OG images through an XHR request (using `@nextcloud/axios`) instead of setting a direct `<img src>` URL to the proxy endpoint. The response MUST be converted to a blob URL and assigned to the image element's `src` attribute.

#### Scenario: Successful OG image load
- **WHEN** a link item is rendered and the OG image proxy returns image data
- **THEN** the component fetches the image via XHR, creates a blob URL, and displays the image in the `<img>` element

#### Scenario: Failed OG image load
- **WHEN** a link item is rendered and the OG image XHR request fails or returns non-image data
- **THEN** the component falls back to the SVG link icon, matching current error behavior

### Requirement: Blob URL memory cleanup
The component SHALL revoke blob URLs created via `URL.createObjectURL` to prevent memory leaks.

#### Scenario: Component destroyed
- **WHEN** the `LinkList` component is destroyed (e.g., user navigates away)
- **THEN** all blob URLs created by the component MUST be revoked via `URL.revokeObjectURL`

#### Scenario: Item leaves filtered list
- **WHEN** an item with a loaded blob URL is removed from the filtered/visible list (e.g., due to search filtering)
- **THEN** the blob URL for that item MUST be revoked

### Requirement: fetchOgImage API function
A new `fetchOgImage(url)` function SHALL be exported from `talk.js`. It MUST use `@nextcloud/axios` with `responseType: 'blob'` to fetch from the OG image proxy endpoint, and MUST return a blob URL string.

#### Scenario: Successful image fetch
- **WHEN** `fetchOgImage(url)` is called with a valid URL
- **THEN** it sends a GET request to `/apps/talk_browser/api/og-image?url=<encoded-url>` with the CSRF token header and returns a blob URL string

#### Scenario: Failed image fetch
- **WHEN** `fetchOgImage(url)` is called and the server returns an error
- **THEN** the function rejects with an error (the caller handles fallback)
