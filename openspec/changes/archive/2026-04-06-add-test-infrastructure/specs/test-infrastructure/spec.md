## ADDED Requirements

### Requirement: Vitest runner configuration
The project SHALL include a `vitest.config.js` at the `talk_browser/` root that configures Vitest to resolve Vue 2.7 and `@nextcloud/*` imports correctly. The configuration SHALL set the test file glob to `tests/js/**/*.test.js`.

#### Scenario: Vitest resolves Vue 2.7 imports
- **WHEN** a test file imports from `vue`
- **THEN** Vitest SHALL resolve to the Vue 2.7 runtime ESM build (`vue/dist/vue.runtime.esm.js`)

#### Scenario: Vitest runs all test files
- **WHEN** `npx vitest run` is executed from the `talk_browser/` directory
- **THEN** all files matching `tests/js/**/*.test.js` SHALL be discovered and executed

### Requirement: npm test scripts
The `package.json` SHALL include a `test` script that runs `vitest run` (single pass) and a `test:watch` script that runs `vitest` in watch mode.

#### Scenario: npm test runs tests once
- **WHEN** `npm test` is executed
- **THEN** Vitest SHALL run all test suites once and exit with code 0 if all pass

#### Scenario: npm run test:watch enters watch mode
- **WHEN** `npm run test:watch` is executed
- **THEN** Vitest SHALL start in watch mode and re-run affected tests on file changes

### Requirement: PHPUnit runner configuration
The project SHALL include a `phpunit.xml` at the `talk_browser/` root that configures PHPUnit 10.x to discover tests in `tests/php/`.

#### Scenario: PHPUnit discovers PHP tests
- **WHEN** `vendor/bin/phpunit` is executed from the `talk_browser/` directory
- **THEN** all test classes in `tests/php/` SHALL be discovered and executed

### Requirement: safeUrl test coverage
The test suite SHALL validate `safeUrl()` behavior for all critical input classes.

#### Scenario: safeUrl accepts https URLs
- **WHEN** `safeUrl('https://example.com/path')` is called
- **THEN** the return value SHALL be `'https://example.com/path'`

#### Scenario: safeUrl accepts http URLs
- **WHEN** `safeUrl('http://example.com')` is called
- **THEN** the return value SHALL be `'http://example.com'`

#### Scenario: safeUrl rejects javascript protocol
- **WHEN** `safeUrl('javascript:alert(1)')` is called
- **THEN** the return value SHALL be `null`

#### Scenario: safeUrl rejects data protocol
- **WHEN** `safeUrl('data:text/html,<script>alert(1)</script>')` is called
- **THEN** the return value SHALL be `null`

#### Scenario: safeUrl returns null for empty input
- **WHEN** `safeUrl(null)`, `safeUrl(undefined)`, or `safeUrl('')` is called
- **THEN** the return value SHALL be `null`

#### Scenario: safeUrl returns null for malformed URLs
- **WHEN** `safeUrl('not-a-url')` is called
- **THEN** the return value SHALL be `null`

### Requirement: safeWebdavUrl test coverage
The test suite SHALL validate `safeWebdavUrl()` path traversal protection and encoding.

#### Scenario: safeWebdavUrl builds correct path
- **WHEN** `safeWebdavUrl('admin/files/photo.jpg')` is called with `getRootUrl()` returning `''`
- **THEN** the return value SHALL be `'/remote.php/webdav/admin/files/photo.jpg'`

#### Scenario: safeWebdavUrl rejects path traversal
- **WHEN** `safeWebdavUrl('admin/../etc/passwd')` is called
- **THEN** the return value SHALL be `''`

#### Scenario: safeWebdavUrl rejects dot segments
- **WHEN** `safeWebdavUrl('./admin/files')` is called
- **THEN** the return value SHALL be `''`

#### Scenario: safeWebdavUrl returns empty for null input
- **WHEN** `safeWebdavUrl(null)` or `safeWebdavUrl(undefined)` is called
- **THEN** the return value SHALL be `''`

#### Scenario: safeWebdavUrl encodes special characters
- **WHEN** `safeWebdavUrl('admin/files/my file (1).jpg')` is called with `getRootUrl()` returning `''`
- **THEN** the return value SHALL contain `my%20file%20(1).jpg` with segments properly URI-encoded

### Requirement: safeFileId test coverage
The test suite SHALL validate `safeFileId()` integer validation.

#### Scenario: safeFileId accepts valid integer
- **WHEN** `safeFileId(42)` or `safeFileId('42')` is called
- **THEN** the return value SHALL be `'42'`

#### Scenario: safeFileId rejects negative numbers
- **WHEN** `safeFileId(-1)` is called
- **THEN** the return value SHALL be `null`

#### Scenario: safeFileId rejects non-numeric strings
- **WHEN** `safeFileId('abc')` or `safeFileId('12abc')` is called
- **THEN** the return value SHALL be `null`

#### Scenario: safeFileId rejects null and empty
- **WHEN** `safeFileId(null)`, `safeFileId(undefined)`, or `safeFileId('')` is called
- **THEN** the return value SHALL be `null`

### Requirement: sortItems test coverage
The test suite SHALL validate `sortItems()` for all sort key and direction combinations.

#### Scenario: sortItems sorts by date descending
- **WHEN** `sortItems(items, 'date-desc')` is called with items having different `timestamp` values
- **THEN** the returned array SHALL be ordered by `timestamp` from highest to lowest

#### Scenario: sortItems sorts by name ascending
- **WHEN** `sortItems(items, 'name-asc', getName)` is called
- **THEN** the returned array SHALL be ordered alphabetically by the value returned by `getName`

#### Scenario: sortItems sorts by size descending
- **WHEN** `sortItems(items, 'size-desc')` is called with items having `messageParameters.file.size`
- **THEN** the returned array SHALL be ordered by file size from largest to smallest

#### Scenario: sortItems does not mutate input
- **WHEN** `sortItems(items, 'date-asc')` is called
- **THEN** the original `items` array SHALL not be modified

#### Scenario: sortItems returns input for unknown key
- **WHEN** `sortItems(items, 'unknown-asc')` is called
- **THEN** the returned array SHALL preserve the original order

#### Scenario: sortItems handles empty array
- **WHEN** `sortItems([], 'date-desc')` is called
- **THEN** the returned array SHALL be empty

### Requirement: extractUrls test coverage
The test suite SHALL validate `extractUrls()` URL extraction and deduplication.

#### Scenario: extractUrls finds URLs in text
- **WHEN** `extractUrls('Check https://example.com for info')` is called
- **THEN** the returned array SHALL contain `'https://example.com'`

#### Scenario: extractUrls strips trailing punctuation
- **WHEN** `extractUrls('See https://example.com.')` is called
- **THEN** the returned URL SHALL not end with `.`

#### Scenario: extractUrls deduplicates
- **WHEN** `extractUrls('https://a.com and https://a.com again')` is called
- **THEN** the returned array SHALL contain `'https://a.com'` exactly once

#### Scenario: extractUrls returns empty for no URLs
- **WHEN** `extractUrls('no links here')` is called
- **THEN** the returned array SHALL be empty

### Requirement: PHP OG extraction regex test coverage
The PHP test suite SHALL validate the OG meta tag extraction regex patterns in `OgMetaController` and `OgImageController`.

#### Scenario: extractOgField finds og:title with property before content
- **WHEN** HTML contains `<meta property="og:title" content="My Title">`
- **THEN** the extracted title SHALL be `'My Title'`

#### Scenario: extractOgField finds og:title with content before property
- **WHEN** HTML contains `<meta content="My Title" property="og:title">`
- **THEN** the extracted title SHALL be `'My Title'`

#### Scenario: extractOgField falls back to twitter:title
- **WHEN** HTML has no `og:title` but contains `<meta name="twitter:title" content="Tweet Title">`
- **THEN** the extracted title SHALL be `'Tweet Title'`

#### Scenario: extractHtmlTitle falls back to title element
- **WHEN** HTML has no OG or Twitter meta tags but contains `<title>Page Title</title>`
- **THEN** the extracted title SHALL be `'Page Title'`

#### Scenario: extractOgField returns null for missing tags
- **WHEN** HTML contains no matching meta tags
- **THEN** the extracted value SHALL be `null`

### Requirement: PHP URL resolution test coverage
The PHP test suite SHALL validate relative-to-absolute URL resolution in `OgImageController::resolveUrl`.

#### Scenario: resolveUrl keeps absolute https URL
- **WHEN** `resolveUrl('https://cdn.example.com/img.jpg', 'https://example.com/page')` is called
- **THEN** the result SHALL be `'https://cdn.example.com/img.jpg'`

#### Scenario: resolveUrl resolves protocol-relative URL
- **WHEN** `resolveUrl('//cdn.example.com/img.jpg', 'https://example.com/page')` is called
- **THEN** the result SHALL be `'https://cdn.example.com/img.jpg'`

#### Scenario: resolveUrl resolves absolute path
- **WHEN** `resolveUrl('/images/og.png', 'https://example.com/blog/post')` is called
- **THEN** the result SHALL be `'https://example.com/images/og.png'`

#### Scenario: resolveUrl resolves relative path
- **WHEN** `resolveUrl('og.png', 'https://example.com/blog/post')` is called
- **THEN** the result SHALL be `'https://example.com/blog/og.png'`

#### Scenario: resolveUrl rejects non-http schemes
- **WHEN** `resolveUrl('javascript:alert(1)', 'https://example.com')` is called
- **THEN** the result SHALL be `null`

### Requirement: PHP cache TTL test coverage
The PHP test suite SHALL validate the dual-TTL cache behavior where successful entries use 7-day TTL and empty sentinel entries use 1-hour TTL.

#### Scenario: Cache serves fresh successful entry
- **WHEN** a cache entry with non-null title/description has a timestamp less than 7 days old
- **THEN** the cached data SHALL be returned

#### Scenario: Cache expires stale successful entry
- **WHEN** a cache entry with non-null title/description has a timestamp more than 7 days old
- **THEN** the cache SHALL return null (miss)

#### Scenario: Cache expires empty sentinel after 1 hour
- **WHEN** a cache entry with null title and null description has a timestamp more than 1 hour old
- **THEN** the cache SHALL return null (miss), allowing a retry

#### Scenario: Cache serves fresh empty sentinel
- **WHEN** a cache entry with null title and null description has a timestamp less than 1 hour old
- **THEN** the cached empty data SHALL be returned (avoiding repeated failed fetches)
