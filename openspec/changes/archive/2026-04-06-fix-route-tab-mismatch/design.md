## Context

The Nextcloud Talk Browser app uses a PHP backend for route matching and a Vue.js SPA frontend for rendering. When a user navigates to a URL like `/apps/talk_browser/{token}/{tab}`, the PHP router validates the `{tab}` segment against a regex pattern before serving the SPA shell. The SPA then reads the URL path to restore the correct tab state.

Currently, the PHP `$tabPattern` in `appinfo/routes.php:9` is `overview|media|files|audio|links|locations|other`, while the frontend TABS in `src/constants.js` use IDs: `overview`, `media`, `file`, `audio`, `voice`, `links`, `location`, `other`. Three values diverge: `files` vs `file`, `locations` vs `location`, and `voice` is missing from the PHP side entirely.

## Goals / Non-Goals

**Goals:**
- Ensure all frontend tab IDs are accepted by the PHP route pattern so page refresh and direct URL navigation work for every tab.
- Establish a single source of truth for valid tab names (the frontend `TABS` array), with the PHP route pattern kept in sync.

**Non-Goals:**
- Changing the frontend tab IDs or the Talk API object types.
- Adding new tabs or modifying tab behavior.
- Implementing automated validation between PHP routes and JS constants (a future improvement).

## Decisions

**Decision: Update the PHP pattern to match the frontend IDs (not the other way around).**
- Rationale: The frontend tab IDs (`file`, `location`, `voice`) correspond to the Talk share API `objectType` values used throughout the codebase. Changing the frontend would cascade into API calls, data mapping, and component logic. The PHP route pattern is a single string on one line with no downstream dependencies.
- Alternative considered: Changing frontend constants to match PHP — rejected because it would require updating `constants.js`, `App.vue` VALID_TABS, all component `v-if` conditions, and potentially API call parameters.

## Risks / Trade-offs

- **[Risk] Bookmarked URLs with old PHP-only slugs (e.g. `/files`, `/locations`) would stop working** → Mitigation: These URLs already 404 in the SPA because the frontend doesn't recognize them, so no existing functionality is lost. No users can currently reach these URLs successfully.
- **[Risk] Future tab additions could re-introduce mismatch** → Mitigation: The tasks will add a code comment cross-referencing the two files. A future improvement could add a build-time or test-time check.
