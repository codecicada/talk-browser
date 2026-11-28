# ssrf-protection Specification

## Purpose

Defines how the OG proxy endpoints refuse URLs that resolve to private, loopback or reserved addresses, so the server cannot be used to reach internal hosts.

## Requirements

### Requirement: Private IP range rejection
The system SHALL reject any URL whose resolved IP address falls within private, reserved, or loopback ranges before making an outbound HTTP request. Specifically, the following ranges MUST be blocked: IPv4 loopback (127.0.0.0/8), IPv4 private (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16), IPv4 link-local (169.254.0.0/16), IPv4 reserved (0.0.0.0/8), IPv6 loopback (::1), and IPv6 link-local (fe80::/10).

#### Scenario: URL resolving to localhost is blocked
- **WHEN** a user requests OG proxy with `?url=http://127.0.0.1/admin`
- **THEN** the system SHALL return an empty/error response without making any outbound HTTP request

#### Scenario: URL resolving to private network is blocked
- **WHEN** a user requests OG proxy with `?url=http://192.168.1.100/internal`
- **THEN** the system SHALL return an empty/error response without making any outbound HTTP request

#### Scenario: URL resolving to cloud metadata endpoint is blocked
- **WHEN** a user requests OG proxy with `?url=http://169.254.169.254/latest/meta-data/`
- **THEN** the system SHALL return an empty/error response without making any outbound HTTP request

#### Scenario: URL with raw IPv6 loopback is blocked
- **WHEN** a user requests OG proxy with `?url=http://[::1]/secret`
- **THEN** the system SHALL return an empty/error response without making any outbound HTTP request

#### Scenario: Legitimate external URL is allowed
- **WHEN** a user requests OG proxy with `?url=https://example.com/page`
- **THEN** the system SHALL proceed with the outbound HTTP request normally

### Requirement: DNS-based hostname validation
The system SHALL resolve hostnames to their IP addresses and validate ALL resolved IPs before making outbound requests. If any resolved IP falls within a blocked range, the request MUST be rejected.

#### Scenario: Hostname resolving to private IP is blocked
- **WHEN** a user requests OG proxy with a URL whose hostname resolves to `10.0.0.5` via DNS
- **THEN** the system SHALL return an empty/error response without making any outbound HTTP request

#### Scenario: Hostname with mixed public and private IPs is blocked
- **WHEN** a hostname resolves to both `93.184.216.34` (public) and `192.168.1.1` (private)
- **THEN** the system SHALL reject the request because at least one resolved IP is private

#### Scenario: DNS resolution failure is handled safely
- **WHEN** DNS resolution fails for the given hostname
- **THEN** the system SHALL return an empty/error response without making any outbound HTTP request

### Requirement: Raw IP address validation
The system SHALL detect when a URL's host portion is a raw IP address (not a hostname) and validate it directly against blocked ranges without attempting DNS resolution.

#### Scenario: Raw IPv4 private address is blocked
- **WHEN** a user requests OG proxy with `?url=http://10.0.0.1/path`
- **THEN** the system SHALL return an empty/error response without DNS resolution

#### Scenario: Raw IPv4 public address is allowed
- **WHEN** a user requests OG proxy with `?url=http://93.184.216.34/path`
- **THEN** the system SHALL proceed with the request normally

### Requirement: Validation applies to both OG proxy endpoints
The SSRF validation MUST be enforced identically on both the OG image proxy (`/api/og-image`) and the OG meta proxy (`/api/og-meta`) endpoints, using a shared validation service.

#### Scenario: OG image proxy enforces SSRF validation
- **WHEN** a user requests `/api/og-image?url=http://127.0.0.1/`
- **THEN** the system SHALL return HTTP 204 No Content without making an outbound request

#### Scenario: OG meta proxy enforces SSRF validation
- **WHEN** a user requests `/api/og-meta?url=http://127.0.0.1/`
- **THEN** the system SHALL return JSON `{"title": null, "description": null}` without making an outbound request

### Requirement: Validation applies after URL rewriting
The SSRF validation MUST be applied to the final URL that will be fetched (e.g. after Twitter-to-fxtwitter rewriting), not the user-supplied URL.

#### Scenario: Rewritten URL is validated
- **WHEN** a user requests OG proxy with a URL that is rewritten before fetching
- **THEN** the system SHALL validate the rewritten URL's resolved IPs, not the original URL's

### Requirement: Validation applies to every redirect target
Both OG proxy endpoints MUST apply the same SSRF validation to every redirect target before requesting it, resolving relative `Location` values against the URL that issued the redirect. This MUST hold whatever the Nextcloud `allow_local_remote_servers` setting is. A redirect target that fails validation ends the fetch as a failure. More than 5 redirects end the fetch as a failure.

#### Scenario: Image proxy redirect to a private address is blocked
- **WHEN** the OG image proxy fetches a public URL that responds `302` with `Location: http://127.0.0.1/`
- **THEN** the system SHALL return HTTP 204 No Content without requesting `127.0.0.1`

#### Scenario: Meta proxy redirect to the cloud metadata endpoint is blocked
- **WHEN** the OG meta proxy fetches a public URL that responds `301` with `Location: http://169.254.169.254/latest/meta-data/`
- **THEN** the system SHALL return JSON `{"title": null, "description": null}` without requesting `169.254.169.254`

#### Scenario: OG image URL redirecting to a private address is blocked
- **WHEN** the page's OG image URL is public and responds `302` with `Location: http://10.0.0.5/img.png`
- **THEN** the system SHALL return HTTP 204 No Content without requesting `10.0.0.5`

#### Scenario: Relative redirect is resolved and validated
- **WHEN** a public URL responds `302` with `Location: /next`
- **THEN** the system SHALL validate and request `/next` on the same scheme and host

#### Scenario: Redirect to a public address is followed
- **WHEN** a public URL redirects to another public URL that returns HTML with OG tags
- **THEN** the system SHALL return the OG data from the final page

#### Scenario: Redirect limit is enforced
- **WHEN** a public URL redirects 6 times in a row
- **THEN** the system SHALL treat the fetch as failed and stop after the fifth redirect

#### Scenario: Protection holds when Nextcloud allows local servers
- **GIVEN** the Nextcloud configuration sets `allow_local_remote_servers` to `true`
- **WHEN** a public URL redirects to `http://192.168.1.1/`
- **THEN** the system SHALL treat the fetch as failed without requesting `192.168.1.1`
