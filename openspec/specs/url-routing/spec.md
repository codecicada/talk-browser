# url-routing Specification

## Purpose

Defines how the tab identifiers in the PHP routes and the frontend stay consistent, so every tab URL loads the matching tab.

## Requirements

### Requirement: PHP route tab pattern matches frontend tab IDs
The PHP route pattern for the `{tab}` segment in `appinfo/routes.php` SHALL accept exactly the same set of tab identifiers used by the frontend in `src/constants.js` TABS array and `src/App.vue` VALID_TABS array. The canonical tab IDs are: `overview`, `media`, `file`, `audio`, `voice`, `links`, `location`, `other`.

#### Scenario: Page refresh on the file tab
- **WHEN** a user is on `/apps/talk_browser/{token}/file` and refreshes the page
- **THEN** the PHP router SHALL match the route and serve the SPA shell, and the frontend SHALL restore the "file" tab

#### Scenario: Page refresh on the voice tab
- **WHEN** a user is on `/apps/talk_browser/{token}/voice` and refreshes the page
- **THEN** the PHP router SHALL match the route and serve the SPA shell, and the frontend SHALL restore the "voice" tab

#### Scenario: Page refresh on the location tab
- **WHEN** a user is on `/apps/talk_browser/{token}/location` and refreshes the page
- **THEN** the PHP router SHALL match the route and serve the SPA shell, and the frontend SHALL restore the "location" tab

#### Scenario: Direct navigation to a valid tab URL
- **WHEN** a user navigates directly to `/apps/talk_browser/{token}/{tab}` where `{tab}` is any of `overview`, `media`, `file`, `audio`, `voice`, `links`, `location`, `other`
- **THEN** the PHP router SHALL accept the URL and the SPA SHALL display the corresponding tab

#### Scenario: Invalid tab slug is rejected
- **WHEN** a user navigates to `/apps/talk_browser/{token}/invalid`
- **THEN** the PHP router SHALL NOT match the route, resulting in a 404 response

### Requirement: Tab identifier consistency across layers
The set of valid tab identifiers SHALL be defined in exactly three places — the PHP `$tabPattern` in `appinfo/routes.php`, the frontend `TABS` array in `src/constants.js` and `VALID_TABS` in `src/App.vue` — and these three sets MUST be identical. A cross-reference comment SHALL exist in `routes.php` and `constants.js`. An automated test (`tests/js/routesSync.test.js`) SHALL verify that the sets are identical and that no `/api/*` route can be matched by the `{token}` routes.

#### Scenario: Developer adds a new tab
- **WHEN** a developer adds a new tab entry to `src/constants.js` TABS array
- **THEN** the cross-reference comment in that file SHALL remind them to also update `appinfo/routes.php`, and vice versa

#### Scenario: Tab id missing from the route pattern
- **GIVEN** a `TABS[].id` that `$tabPattern` does not list
- **WHEN** `npm test` runs
- **THEN** the test SHALL fail and name the missing id

#### Scenario: VALID_TABS drifts
- **GIVEN** `VALID_TABS` in `src/App.vue` lacks a `TABS[].id` or lists an unknown id
- **WHEN** `npm test` runs
- **THEN** the test SHALL fail and name the id

#### Scenario: Token route shadows an API endpoint
- **GIVEN** `$tokenPattern` and `$tabPattern` would let `/{token}` or `/{token}/{tab}` match an `/api/…` URL declared in `routes.php`
- **WHEN** `npm test` runs
- **THEN** the test SHALL fail and name the shadowed URL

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
