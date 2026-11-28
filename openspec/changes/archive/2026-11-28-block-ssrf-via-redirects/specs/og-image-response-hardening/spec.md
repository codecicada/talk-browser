# Spec Delta

## MODIFIED Requirements

### Requirement: SVG content type rejection
The system SHALL reject image responses with an `image/svg+xml` content type during the fetch phase. When the remote server returns SVG content, the system SHALL discard the response and treat it as a fetch failure (no OG image found), returning an empty/error response to the client. The content type SHALL be taken from the final response only, never from a redirect response.

#### Scenario: Remote returns SVG content type
- **WHEN** the OG image proxy fetches an OG image URL and the remote server responds with `Content-Type: image/svg+xml`
- **THEN** the system SHALL discard the response and return HTTP 204 No Content to the client

#### Scenario: Remote returns SVG with charset parameter
- **WHEN** the OG image proxy fetches an OG image URL and the remote server responds with `Content-Type: image/svg+xml; charset=utf-8`
- **THEN** the system SHALL discard the response and return HTTP 204 No Content to the client

#### Scenario: SVG behind a redirect that declares a raster type
- **WHEN** the OG image URL responds `302` with `Content-Type: image/png` and its redirect target responds with `Content-Type: image/svg+xml`
- **THEN** the system SHALL discard the response and return HTTP 204 No Content to the client

#### Scenario: Legitimate raster image is not affected
- **WHEN** the OG image proxy fetches an OG image URL and the remote server responds with `Content-Type: image/jpeg`
- **THEN** the system SHALL serve the image normally with all security headers

#### Scenario: PNG image is not affected
- **WHEN** the OG image proxy fetches an OG image URL and the remote server responds with `Content-Type: image/png`
- **THEN** the system SHALL serve the image normally with all security headers

#### Scenario: WebP image is not affected
- **WHEN** the OG image proxy fetches an OG image URL and the remote server responds with `Content-Type: image/webp`
- **THEN** the system SHALL serve the image normally with all security headers

## ADDED Requirements

### Requirement: Image body size is bounded while reading
The OG image proxy SHALL stop reading an image body once it exceeds 5 MiB and SHALL treat that image as a fetch failure. It SHALL NOT read the rest of the body.

#### Scenario: Oversized image is rejected without a full read
- **WHEN** the OG image URL responds with a 6 MiB `image/png` body
- **THEN** the system SHALL return HTTP 204 No Content after reading no more than 5 MiB plus one 8 KiB read buffer

#### Scenario: Image at the limit is served
- **WHEN** the OG image URL responds with an `image/png` body of exactly 5 MiB
- **THEN** the system SHALL serve the image normally with all security headers

### Requirement: Page HTML read is bounded
Both OG proxy endpoints SHALL read at most 2 MiB of a page's HTML and SHALL extract OG data from that prefix only.

#### Scenario: OG tags within the limit are found in a large page
- **WHEN** a page returns 3 MiB of HTML with `og:title` in its first 1 MiB
- **THEN** the OG meta proxy SHALL return that title after reading no more than 2 MiB plus one 8 KiB read buffer

#### Scenario: OG image tag beyond the limit is ignored
- **WHEN** a page returns 3 MiB of HTML with its only `og:image` tag after the first 2 MiB
- **THEN** the OG image proxy SHALL return HTTP 204 No Content
