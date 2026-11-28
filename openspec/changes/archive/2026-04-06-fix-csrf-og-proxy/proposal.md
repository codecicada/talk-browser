## Why

Both OG proxy endpoints (`OgImageController::proxy` and `OgMetaController::proxy`) use `#[NoCSRFRequired]`, disabling CSRF protection on server-side outbound request endpoints. This allows any malicious page to trigger SSRF attacks by embedding `<img src="/apps/talk_browser/api/og-image?url=http://internal-host/secret">` in the victim's browser session, since the browser will send cookies automatically without a CSRF token check.

## What Changes

- **Remove `#[NoCSRFRequired]` from `OgMetaController::proxy`**: The `fetchOgMeta()` frontend function already uses `@nextcloud/axios`, which sends CSRF tokens automatically. No frontend change needed.
- **Remove `#[NoCSRFRequired]` from `OgImageController::proxy`**: This endpoint is currently used as a direct `<img src="...">` URL, which means the browser cannot send the CSRF request token header. The frontend must be updated to fetch images via XHR and use blob URLs instead.
- **Update `LinkList.vue` to fetch OG images via XHR**: Replace the direct `<img :src="ogProxyUrl(...)">` pattern with an approach that fetches the image as a blob through `@nextcloud/axios` (which includes CSRF tokens), then sets the `<img>` src to a blob URL. This ensures CSRF protection works for both endpoints.

## Capabilities

### New Capabilities
- `csrf-og-proxy`: Enforce CSRF protection on all OG proxy endpoints and update the frontend image loading to work with CSRF-protected image proxy via XHR blob fetching.

### Modified Capabilities
<!-- No existing specs have requirements changing -->

## Impact

- **Backend**: `OgImageController.php` and `OgMetaController.php` — removal of `#[NoCSRFRequired]` attribute.
- **Frontend**: `LinkList.vue` — OG image loading changes from direct `<img src>` to XHR blob fetch. `talk.js` — new `fetchOgImage()` API function.
- **Security**: Closes SSRF attack vector via CSRF on both OG proxy endpoints.
- **UX**: No visible change. Images still load lazily with the same error fallback behavior.
