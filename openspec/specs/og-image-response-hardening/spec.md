# og-image-response-hardening Specification

## Purpose

Defines the response headers and content-type checks the OG image proxy applies, so a proxied image cannot run scripts or be rendered as a page.

## Requirements

### Requirement: Content-Security-Policy header on proxied image responses
The system SHALL include a `Content-Security-Policy: default-src 'none'` header on every successful image response returned by the OG image proxy endpoint. This prevents any embedded scripts, styles, or external resource loads from executing within the response context.

#### Scenario: SVG with embedded script is neutralised by CSP
- **WHEN** the OG image proxy returns an image response to the browser
- **THEN** the response SHALL include the header `Content-Security-Policy: default-src 'none'`

#### Scenario: CSP header is present on cached image responses
- **WHEN** the OG image proxy serves an image from its disk cache
- **THEN** the response SHALL include the header `Content-Security-Policy: default-src 'none'`

### Requirement: X-Content-Type-Options header on proxied image responses
The system SHALL include an `X-Content-Type-Options: nosniff` header on every successful image response returned by the OG image proxy endpoint. This prevents the browser from MIME-sniffing the response content into an executable type.

#### Scenario: Browser respects declared Content-Type
- **WHEN** the OG image proxy returns an image response
- **THEN** the response SHALL include the header `X-Content-Type-Options: nosniff`

### Requirement: Content-Disposition header on proxied image responses
The system SHALL include a `Content-Disposition: inline; filename="og-image"` header on every successful image response returned by the OG image proxy endpoint. This explicitly controls inline rendering and prevents the remote's original filename from leaking through.

#### Scenario: Image renders inline with generic filename
- **WHEN** the OG image proxy returns an image response
- **THEN** the response SHALL include the header `Content-Disposition: inline; filename="og-image"`

#### Scenario: Direct navigation to proxy URL shows image inline
- **WHEN** a user navigates directly to the OG image proxy URL in a browser
- **THEN** the browser SHALL render the image inline rather than triggering a download

### Requirement: SVG content type rejection
The system SHALL reject image responses with an `image/svg+xml` content type during the fetch phase. When the remote server returns SVG content, the system SHALL discard the response and treat it as a fetch failure (no OG image found), returning an empty/error response to the client.

#### Scenario: Remote returns SVG content type
- **WHEN** the OG image proxy fetches an OG image URL and the remote server responds with `Content-Type: image/svg+xml`
- **THEN** the system SHALL discard the response and return HTTP 204 No Content to the client

#### Scenario: Remote returns SVG with charset parameter
- **WHEN** the OG image proxy fetches an OG image URL and the remote server responds with `Content-Type: image/svg+xml; charset=utf-8`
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
