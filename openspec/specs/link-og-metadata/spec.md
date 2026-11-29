# link-og-metadata Specification

## Purpose

How the Links tab fetches each row's Open Graph metadata and image, and how it frees the image blob URLs it creates.

## Requirements

### Requirement: OG data fetched once per row
The link list SHALL fetch OG metadata at most once per URL and the OG image at most once per row while a fetch for it is in flight or its result is stored.

#### Scenario: Metadata fetch pending when the list changes
- **GIVEN** a row's OG metadata fetch is pending
- **WHEN** `filtered` changes and the row intersects again
- **THEN** no second metadata fetch starts for that URL

#### Scenario: Image fetch pending when the list changes
- **GIVEN** a row's OG image fetch is pending
- **WHEN** `filtered` changes
- **THEN** no second image fetch starts for that row

#### Scenario: Image fails after its row left the list
- **GIVEN** a row's OG image fetch is pending
- **WHEN** the row leaves `filtered`, the fetch fails, then the row returns
- **THEN** the row's image is fetched again

#### Scenario: Rows with metadata are not observed
- **GIVEN** a row's OG metadata is stored or pending
- **WHEN** the list re-observes its rows
- **THEN** that row is not observed

### Requirement: OG image blob URLs always revoked
Every blob URL the link list receives SHALL either be shown on a row in `filtered` or be revoked.

#### Scenario: Image resolves after its row left the list
- **GIVEN** a row's OG image fetch is pending
- **WHEN** the row leaves `filtered`, then the fetch resolves
- **THEN** the blob URL is revoked at once and not stored

#### Scenario: Image resolves after destroy
- **GIVEN** a row's OG image fetch is pending
- **WHEN** the list is destroyed, then the fetch resolves
- **THEN** the blob URL is revoked
