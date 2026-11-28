## 1. Backend: Remove NoCSRFRequired attributes

- [x] 1.1 Remove `#[NoCSRFRequired]` from `OgMetaController::proxy()` in `talk_browser/lib/Controller/OgMetaController.php` (line 51)
- [x] 1.2 Remove `#[NoCSRFRequired]` from `OgImageController::proxy()` in `talk_browser/lib/Controller/OgImageController.php` (line 53)

## 2. Frontend API: Add fetchOgImage function

- [x] 2.1 Add `fetchOgImage(url)` to `talk_browser/src/api/talk.js` that uses `axios.get` with `responseType: 'blob'` to call the OG image proxy endpoint and returns a blob URL via `URL.createObjectURL`

## 3. Frontend component: XHR blob image loading

- [x] 3.1 Import `fetchOgImage` in `LinkList.vue` and add a reactive data map `ogBlobUrls` (item.id -> blob URL string)
- [x] 3.2 Replace direct `<img :src="ogProxyUrl(...)">` with `<img :src="ogBlobUrls[item.id]">` and trigger XHR fetch when items enter the filtered list
- [x] 3.3 Update error handling: on XHR failure, set `ogFailed[item.id] = true` to trigger fallback SVG icon
- [x] 3.4 Remove the `ogProxyUrl()` method (no longer needed)

## 4. Frontend: Blob URL memory cleanup

- [x] 4.1 Add a `beforeDestroy` lifecycle hook that iterates `ogBlobUrls` and calls `URL.revokeObjectURL` for each entry
- [x] 4.2 When items leave the filtered list (e.g., search change), revoke blob URLs for removed items

## 5. Verification

- [x] 5.1 Verify that `fetchOgMeta` still works (no frontend change needed, just confirm CSRF token is sent by `@nextcloud/axios`)
- [x] 5.2 Verify OG images load correctly via XHR blob fetch in the browser
- [x] 5.3 Verify that requests without CSRF tokens to both endpoints are rejected (e.g., direct browser navigation to the endpoint URL returns an error)

## 6. QA Testing

- [x] 6.1 Build the app (`npm run build`) and sync to the Docker container (`./sync-app.sh`)
- [x] 6.2 Open the Links tab and verify OG images still display correctly (loaded via blob URLs)
- [x] 6.3 Verify OG metadata (title/description) still loads for link previews
- [x] 6.4 Open browser DevTools Network tab and confirm OG requests include the CSRF token header
- [x] 6.5 Confirm that direct browser access to `/api/og-image?url=...` without CSRF token is rejected

## 7. Version Bump

- [x] 7.1 Bump the patch version in `appinfo/info.xml` (security/bugfix warrants a patch bump)
- [x] 7.2 Ensure `package.json` version matches `appinfo/info.xml`
