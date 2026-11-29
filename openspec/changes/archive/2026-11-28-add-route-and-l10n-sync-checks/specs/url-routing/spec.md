## MODIFIED Requirements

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
