# Spec Delta

## ADDED Requirements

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
