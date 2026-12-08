## MODIFIED Requirements

### Requirement: Store listing metadata
`info.xml` SHALL declare a `<website>` and `<bugs>` pointing at the public repository, and HTTPS `<screenshot>` entries of at most 2 MiB each that the repository holds: the Overview, Images & Video, Links and Locations views, in that order. The description SHALL name the app "Talk Browser".

#### Scenario: Screenshot resolves
- **GIVEN** each `<screenshot>` URL in `info.xml` points at `docs/screenshots/` on `main`
- **THEN** that file exists in the repository and is at most 2 MiB

#### Scenario: Screenshots in listing order
- **WHEN** the `<screenshot>` entries are read in order
- **THEN** they are `overview.png`, `media.png`, `links.png` and `locations.png`

#### Scenario: Description uses the app name
- **WHEN** the `<description>` is read
- **THEN** it says "Talk Browser" and not "Talk Content Browser"
