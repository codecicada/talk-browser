## MODIFIED Requirements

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
