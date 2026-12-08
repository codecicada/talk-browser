# Tasks

Commands run from `talk_browser/`.

## 1. Core icon check

- [x] 1.1 Add `tests/js/fixtures/core-icons.json` (icon names from nextcloud/server `core/src/icons.js`, present on both stable29 and stable32) and `tests/js/coreIcons.test.js`: every tab icon in `TABS`, and every standalone `icon-*` class in `src/**/*.{js,vue}`, minus a `-dark`/`-white` suffix, is in the fixture.
  - tdd: yes — scenario *Unknown icon class in the source*
  - accept: fails on `icon-microphone` and `icon-deck` before 1.2
  - red: `npx vitest run tests/js/coreIcons.test.js` → `× tab voice uses a core icon (icon-microphone)`, `× components/GenericList.vue: icon-deck is a core icon` (5 failed)
- [x] 1.2 Replace `icon-microphone` with `icon-audio` in `src/constants.js` (voice tab) and `src/components/AudioList.vue` (both spans); replace `icon-deck` with `icon-category-organization` in `src/components/GenericList.vue` `itemIcon`.
  - tdd: yes — turns 1.1 green; scenarios *Voice notes tab*, *Voice note list item*, *Deck card item*
  - accept: `npx vitest run tests/js/coreIcons.test.js` passes; `npm test` and `npm run lint` pass

## Workflow follow-up

- Open the PR, verify CI green by name, archive, verify the applied delta. Merge only on request.
