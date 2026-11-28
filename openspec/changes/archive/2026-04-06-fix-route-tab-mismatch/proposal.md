## Why

The PHP route pattern in `appinfo/routes.php` defines the allowed `{tab}` segment as `overview|media|files|audio|links|locations|other`, but the frontend tab IDs in `src/constants.js` and `src/App.vue` use different names: `file` (not `files`), `location` (not `locations`), and `voice` (which is absent from the PHP pattern entirely). This mismatch means that when a user navigates to a tab via the SPA and then refreshes the page, URLs like `/apps/talk_browser/{token}/file` or `/apps/talk_browser/{token}/voice` return a 404 because the PHP router rejects the tab segment.

## What Changes

- Update the `$tabPattern` regex in `appinfo/routes.php` to match the frontend tab IDs exactly: `overview|media|file|audio|voice|links|location|other`.
- No frontend changes are needed — the frontend already uses the correct, canonical tab IDs.

## Capabilities

### New Capabilities
- `url-routing`: Defines the contract between PHP server-side routes and frontend tab identifiers, ensuring all valid tab IDs are accepted by both layers so that direct URL access and page refresh work correctly.

### Modified Capabilities
<!-- No existing specs are affected by this change. -->

## Impact

- **Code**: `talk_browser/appinfo/routes.php` — the `$tabPattern` variable on line 9.
- **User-facing**: Fixes 404 errors on page refresh or direct navigation to `/apps/talk_browser/{token}/file`, `/apps/talk_browser/{token}/voice`, and `/apps/talk_browser/{token}/location`.
- **APIs / Dependencies**: No API changes. No dependency changes.
