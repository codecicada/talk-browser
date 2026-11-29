# test-infrastructure Specification

## Purpose

Defines the JavaScript test runner, its npm scripts, the unit tests that pin down the URL, sort, extraction and concurrency helpers, and the coverage gate on those helpers.

## Requirements

### Requirement: Vitest runner configuration
`talk_browser/vitest.config.js` SHALL run every `tests/js/**/*.test.js` file in a Node environment.

#### Scenario: All test files run
- **WHEN** `npx vitest run` runs in `talk_browser/`
- **THEN** every file matching `tests/js/**/*.test.js` SHALL be discovered and executed

### Requirement: npm test scripts
`talk_browser/package.json` SHALL define `test` (`vitest run`), `test:watch` (`vitest`) and `test:coverage` (`vitest run --coverage`).

#### Scenario: npm test runs once
- **WHEN** `npm test` runs and every test passes
- **THEN** Vitest SHALL run each suite once and exit with code 0

#### Scenario: Watch mode
- **WHEN** `npm run test:watch` runs
- **THEN** Vitest SHALL stay running and re-run affected tests on file changes

### Requirement: Helper branch-coverage gate
`npm run test:coverage` SHALL measure coverage of `talk_browser/src/utils/**` only and SHALL fail when its branch, function, line or statement coverage is below 100%.

#### Scenario: Full coverage passes
- **GIVEN** every test passes and every branch and line in `src/utils/**` runs
- **WHEN** `npm run test:coverage` runs
- **THEN** it SHALL exit with code 0

#### Scenario: An untested branch fails the gate
- **GIVEN** a branch in `src/utils/**` that no test runs
- **WHEN** `npm run test:coverage` runs
- **THEN** it SHALL exit non-zero and report the branch threshold miss

#### Scenario: An untested helper without branches fails the gate
- **GIVEN** a file in `src/utils/**` with no conditionals that no test imports
- **WHEN** `npm run test:coverage` runs
- **THEN** it SHALL exit non-zero

### Requirement: safeUrl test coverage
The suite SHALL prove that `safeUrl()` returns http and https URLs unchanged and `null` for anything else.

#### Scenario: Web schemes accepted
- **WHEN** `safeUrl` gets `https://example.com/path`, `http://example.com` or `HTTPS://X`
- **THEN** it SHALL return the input unchanged

#### Scenario: Script and other schemes rejected
- **WHEN** `safeUrl` gets a `javascript:`, `data:`, `vbscript:`, `ftp:` or `file:` URL
- **THEN** it SHALL return `null`

#### Scenario: Empty or malformed input rejected
- **WHEN** `safeUrl` gets `null`, `undefined`, `''` or `not-a-url`
- **THEN** it SHALL return `null`

### Requirement: safeWebdavUrl test coverage
The suite SHALL prove that `safeWebdavUrl()` builds `<root>/remote.php/webdav/<path>`, encodes each segment, trims leading and trailing slashes, and rejects dot and empty segments.

#### Scenario: Path under the root
- **GIVEN** `getRootUrl()` returns `''`
- **WHEN** `safeWebdavUrl('admin/files/photo.jpg')` is called
- **THEN** it SHALL return `/remote.php/webdav/admin/files/photo.jpg`

#### Scenario: Segments encoded, separators kept
- **WHEN** a segment holds a space, `#` or `?`
- **THEN** that segment SHALL be percent-encoded and every `/` SHALL be kept

#### Scenario: Encoded dots stay encoded
- **WHEN** a segment is `%2e%2e`
- **THEN** the output SHALL hold `%252e%252e`

#### Scenario: Dot segments rejected
- **WHEN** any segment is `.` or `..`
- **THEN** it SHALL return `''`

#### Scenario: Leading and trailing slashes trimmed
- **GIVEN** `getRootUrl()` returns `''`
- **WHEN** `safeWebdavUrl('/a')` or `safeWebdavUrl('a/')` is called
- **THEN** it SHALL return `/remote.php/webdav/a`

#### Scenario: Inner empty segment rejected
- **WHEN** the path holds `//` between two segments, as in `'a//b'`
- **THEN** it SHALL return `''`

#### Scenario: Slash-only path rejected
- **WHEN** it gets `'/'` or `'//'`
- **THEN** it SHALL return `''`

#### Scenario: Empty input rejected
- **WHEN** it gets `null`, `undefined` or `''`
- **THEN** it SHALL return `''`

### Requirement: safeFileId test coverage
The suite SHALL prove that `safeFileId()` returns a canonical non-negative integer string or `null`.

#### Scenario: Integer accepted
- **WHEN** `safeFileId` gets `'12'`, `12` or `0`
- **THEN** it SHALL return `'12'`, `'12'` or `'0'`

#### Scenario: Non-integer rejected
- **WHEN** `safeFileId` gets `'12abc'`, `-1`, `1.5`, `' '`, `'012'`, `NaN`, `null`, `undefined` or `''`
- **THEN** it SHALL return `null`

### Requirement: sortItems test coverage
The suite SHALL prove every key and direction of `sortItems()`, and that it never mutates its input.

#### Scenario: Every key and direction
- **WHEN** items are sorted by `date`, `name`, `size` or `count`, `asc` or `desc`
- **THEN** they SHALL be ordered by `timestamp`, case-insensitive name, `messageParameters.file.size` or `count`

#### Scenario: Missing fields count as 0
- **WHEN** an item lacks the sort field
- **THEN** it SHALL sort as if the field were 0

#### Scenario: Input not mutated
- **WHEN** `sortItems` returns
- **THEN** the input array SHALL keep its original order

#### Scenario: Nothing to sort
- **WHEN** the key is unknown, the sort is empty, or the list is empty
- **THEN** the input order SHALL be kept

### Requirement: extractUrls test coverage
The suite SHALL prove that `extractUrls()` finds http and https URLs, strips trailing punctuation and removes duplicates.

#### Scenario: Trailing punctuation stripped
- **WHEN** a URL is followed by any of `.,;:!?)'`
- **THEN** the returned URL SHALL not include them

#### Scenario: Duplicates removed
- **WHEN** the same URL appears twice, with or without trailing punctuation
- **THEN** it SHALL be returned once, in first-seen order

#### Scenario: No URLs
- **WHEN** the text holds no http or https URL
- **THEN** it SHALL return `[]`

### Requirement: ConcurrencyLimiter test coverage
The suite SHALL prove that `ConcurrencyLimiter` caps running tasks, starts them in FIFO order, frees slots on failure, and that `clear()` drops only pending tasks.

#### Scenario: Cap respected
- **GIVEN** `new ConcurrencyLimiter(2)` and five queued tasks
- **WHEN** they run to completion
- **THEN** no more than 2 SHALL run at once and each result SHALL reach its caller

#### Scenario: FIFO start order
- **WHEN** a running task settles
- **THEN** the oldest pending task SHALL start next

#### Scenario: Rejection frees the slot
- **WHEN** a running task rejects or throws
- **THEN** its caller SHALL get the error and the next pending task SHALL start

#### Scenario: clear() keeps running tasks
- **WHEN** `clear()` is called with tasks running and pending
- **THEN** the running tasks SHALL finish and the pending ones SHALL never start
