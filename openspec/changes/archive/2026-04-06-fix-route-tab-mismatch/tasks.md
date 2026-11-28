## 1. Fix PHP Route Pattern

- [x] 1.1 In `talk_browser/appinfo/routes.php`, change `$tabPattern` on line 9 from `'overview|media|files|audio|links|locations|other'` to `'overview|media|file|audio|voice|links|location|other'` (fix `files` → `file`, `locations` → `location`, add `voice`)
- [x] 1.2 Add a comment above `$tabPattern` cross-referencing `src/constants.js` TABS, e.g. `// IMPORTANT: Keep in sync with TABS[].id in src/constants.js`

## 2. Add Cross-Reference Comment in Frontend

- [x] 2.1 In `talk_browser/src/constants.js`, add a comment near the TABS array cross-referencing `appinfo/routes.php`, e.g. `// IMPORTANT: Keep tab IDs in sync with $tabPattern in appinfo/routes.php`

## 3. Verification

- [x] 3.1 Manually verify that navigating to `/apps/talk_browser/{token}/file` and refreshing the page loads the SPA (no 404)
- [x] 3.2 Manually verify that navigating to `/apps/talk_browser/{token}/voice` and refreshing the page loads the SPA (no 404)
- [x] 3.3 Manually verify that navigating to `/apps/talk_browser/{token}/location` and refreshing the page loads the SPA (no 404)
- [x] 3.4 Verify that navigating to `/apps/talk_browser/{token}/invalid` still returns a 404

## 4. QA Testing

- [x] 4.1 Build the app (`npm run build`) and sync to the Docker container (`./sync-app.sh`)
- [x] 4.2 Navigate to each tab and verify the URL updates correctly in the browser address bar
- [x] 4.3 Refresh the page on each tab URL and verify no 404 errors occur
- [x] 4.4 Test that the overview tab still works as the default

## 5. Version Bump

- [x] 5.1 Bump the patch version in `appinfo/info.xml` (security/bugfix warrants a patch bump)
- [x] 5.2 Ensure `package.json` version matches `appinfo/info.xml`
