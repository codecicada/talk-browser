## 1. Frontend Test Infrastructure

- [x] 1.1 Install Vitest as a devDependency in `talk_browser/package.json` (`vitest`)
- [x] 1.2 Create `talk_browser/vitest.config.js` with Vue 2.7 resolve aliases (`vue`, `vue-demi`) and test glob `tests/js/**/*.test.js`
- [x] 1.3 Add `"test": "vitest run"` and `"test:watch": "vitest"` scripts to `talk_browser/package.json`
- [x] 1.4 Create directory structure `talk_browser/tests/js/utils/` and `talk_browser/tests/js/api/`

## 2. JS Unit Tests — url.js

- [x] 2.1 Create `tests/js/utils/url.test.js` with a `vi.mock('@nextcloud/router')` setup that stubs `getRootUrl()` to return `''`
- [x] 2.2 Write `safeUrl` tests: accepts `https://` and `http://`, rejects `javascript:`, `data:`, `ftp:`, returns `null` for `null`/`undefined`/`''`/malformed strings
- [x] 2.3 Write `safeWebdavUrl` tests: builds correct path with empty root, rejects `..` and `.` traversal, returns `''` for null/undefined, encodes special characters in segments
- [x] 2.4 Write `safeFileId` tests: accepts valid integers (number and string), rejects negatives, non-numeric strings, floats, `null`/`undefined`/`''`

## 3. JS Unit Tests — sort.js

- [x] 3.1 Create `tests/js/utils/sort.test.js`
- [x] 3.2 Write `sortItems` tests: date-desc, date-asc, name-asc with `getName`, size-desc via `messageParameters.file.size`, count-desc
- [x] 3.3 Write non-mutation test: verify original array is unchanged after sort
- [x] 3.4 Write edge-case tests: empty array, unknown sort key, null/empty sort string

## 4. JS Unit Tests — extractUrls

- [x] 4.1 Create `tests/js/api/extractUrls.test.js`
- [x] 4.2 Write tests: finds URLs in text, strips trailing punctuation (`.`, `)`, `,`), deduplicates identical URLs, returns empty array for text with no URLs

## 5. Backend Test Infrastructure

- [x] 5.1 Create or update `talk_browser/composer.json` to add `phpunit/phpunit: ^10.5` as a `require-dev` dependency with PSR-4 autoload for test namespace
- [x] 5.2 Create `talk_browser/phpunit.xml` configuring test directory `tests/php/` with bootstrap pointing to `vendor/autoload.php`
- [x] 5.3 Create directory structure `talk_browser/tests/php/Controller/`

## 6. PHP Unit Tests — OG Extraction Regex

- [x] 6.1 Create `tests/php/Controller/OgMetaControllerTest.php` using reflection to test `extractOgField` and `extractHtmlTitle` private methods
- [x] 6.2 Write tests for `extractOgField`: finds `og:title` (property before content), finds `og:title` (content before property), falls back to `twitter:title`, returns `null` when no matching tags, handles HTML entities in content
- [x] 6.3 Write tests for `extractHtmlTitle`: extracts `<title>` content, returns `null` when no title element

## 7. PHP Unit Tests — URL Resolution

- [x] 7.1 Create `tests/php/Controller/OgImageControllerTest.php` using reflection to test `resolveUrl` and `extractOgImage` private methods
- [x] 7.2 Write tests for `resolveUrl`: keeps absolute https URL, resolves protocol-relative `//` URL, resolves absolute path `/`, resolves relative path, rejects `javascript:` scheme, returns `null` for missing base scheme

## 8. PHP Unit Tests — Cache TTL Logic

- [x] 8.1 In `OgMetaControllerTest.php`, test `readCache` TTL logic via reflection: fresh successful entry (< 7 days) returns data, stale successful entry (> 7 days) returns null, fresh empty sentinel (< 1 hour) returns data, stale empty sentinel (> 1 hour) returns null

## 9. Validation

- [x] 9.1 Run `npm test` from `talk_browser/` and verify all JS tests pass
- [x] 9.2 Run `vendor/bin/phpunit` from `talk_browser/` and verify all PHP tests pass
- [x] 9.3 Run `npm run build` and verify the existing production build is unaffected by new devDependencies

## 10. QA Testing

- [x] 10.1 Run `npm test` and verify all frontend tests pass
- [x] 10.2 Run PHPUnit and verify all backend tests pass
- [x] 10.3 Verify test coverage reports are generated correctly
- [x] 10.4 Build the app (`npm run build`) and verify the build still succeeds with test infrastructure in place

## 11. Version Bump

- [x] 11.1 Bump the version in `appinfo/info.xml` (increment patch, minor, or major as appropriate for this change)
- [x] 11.2 Ensure `package.json` version matches `appinfo/info.xml`
