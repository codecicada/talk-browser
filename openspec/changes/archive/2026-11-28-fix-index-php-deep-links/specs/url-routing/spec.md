## ADDED Requirements

### Requirement: Deep links parse with and without the front controller
The frontend SHALL read the conversation token and tab from `{webroot}/apps/talk_browser/{token}/{tab}` and from `{webroot}/index.php/apps/talk_browser/{token}/{tab}`, matching the web root, the optional `/index.php` and the app prefix at the start of the path only. A tab outside `VALID_TABS` SHALL read as no tab. The app SHALL keep writing URLs in the form `generateUrl` returns.

#### Scenario: Front-controller deep link
- **GIVEN** a conversation with token `{token}`
- **WHEN** a user opens `/index.php/apps/talk_browser/{token}/links`
- **THEN** the SPA SHALL select that conversation and show the Links tab

#### Scenario: Subdirectory web root
- **GIVEN** Nextcloud is installed under `/nextcloud`
- **WHEN** the path is `/nextcloud/apps/talk_browser/{token}/file` or `/nextcloud/index.php/apps/talk_browser/{token}/file`
- **THEN** the token SHALL be `{token}` and the tab `file`

#### Scenario: Unknown tab or trailing slash
- **WHEN** the path is `/index.php/apps/talk_browser/{token}/invalid` or `/index.php/apps/talk_browser/{token}/`
- **THEN** the token SHALL be `{token}` and the tab SHALL be none

#### Scenario: App prefix not at the start
- **WHEN** the path does not start with the web root, an optional `/index.php` and `/apps/talk_browser`
- **THEN** the token and the tab SHALL be none
