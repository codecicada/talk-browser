# Design

## Context

See proposal.md - Why. Vitest 4 runs on Vite 8 with `environment: 'node'` and cannot load `.vue` files. `@nextcloud/vue` 8 pulls in a large tree and expects a Nextcloud page. The components read `@nextcloud/router`, `@nextcloud/l10n`, `@nextcloud/auth`, `@nextcloud/initial-state` and `window.OC`.

## Decision 1: A small SFC transform in `vitest.config.js`

**Decision.** Add an inline Vite plugin that compiles `*.vue` with `vue/compiler-sfc`, which Vue 2.7 already ships. It rewrites the script's default export, attaches the compiled `render` and `staticRenderFns`, and drops `<style>` blocks. The plugin only exists in the Vitest config; webpack keeps `vue-loader`.

**Consequences.**
- No new runtime or build dependency; `npm run build` is unchanged.
- Scoped styles are not applied in tests. No test asserts on styling.

**Alternatives.**
- *`@vitejs/plugin-vue2`:* its peer range stops at Vite 7, so `npm ci` fails with Vitest 4's Vite 8.
- *Testing only the `<script>` objects:* skips the templates, where the URL guards and links live.

## Decision 2: Mock `@nextcloud/*` per test file, `mount` with stub components

**Decision.**
- Each test file mocks `@nextcloud/vue` with render-function stubs from `tests/js/components/stubs.js`, so the library never loads.
- The stubs keep the parts the tests need: `NcButton` emits `click`, `NcEmptyContent` renders its `name` and slots, `NcCheckboxRadioSwitch` emits `update:checked`, `NcTextField` keeps `v-model`.
- `@nextcloud/l10n`, `@nextcloud/router`, `@nextcloud/auth`, `@nextcloud/initial-state` and `../api/talk.js` are mocked with `vi.mock`.
- Components are mounted with `mount` so the real template and child slot content render.

**Consequences.** Tests check our templates and logic, not `@nextcloud/vue` internals. A breaking change in an Nc component's props is not caught here.

**Alternatives.** *`shallowMount`:* the auto-stubs drop slot content, so the ErrorBoundary retry button and the empty states would not render.

## Decision 3: `happy-dom` set per file

**Decision.** Each component test starts with `// @vitest-environment happy-dom`. The global environment stays `node`.

**Consequences.** Existing tests are unchanged. `IntersectionObserver` and `URL.revokeObjectURL` are replaced in the LinkList test so visibility is under test control.

**Alternatives.** *`environmentMatchGlobs` or a global `happy-dom`:* touches every existing test for no gain.
