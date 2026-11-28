## Context

Talk Browser currently has no user-configurable settings. The sidebar (`NcAppNavigation`) contains only the `ConversationPicker` conversation list. The app uses Vue 2.7 with `@nextcloud/vue` v8. All state is local (no Vuex); composables manage conversation list and shared-item state. There is no backend user-preference storage — `localStorage` is the simplest option for client-side preferences.

## Goals / Non-Goals

**Goals:**
- Provide a settings entry point in the sidebar that opens a modal dialog
- Let users toggle visibility of group conversations (types 2 and 3) in the conversation list
- Show app metadata (name, version, licence, repository link) in an About section
- Persist the toggle preference across page reloads via `localStorage`
- Register all new strings for l10n extraction

**Non-Goals:**
- Server-side preference storage (no database-backed user preferences)
- Admin-level settings page (`/settings/admin`)
- Additional settings beyond the group-conversation toggle (future changes can add more)
- Theming or visual customisation options

## Decisions

### 1. Use `NcButton` + `NcDialog` modal for settings

**Choice:** Render a gear-icon `NcButton` at the bottom of the sidebar (in the `#footer` slot of `NcAppNavigation`) that opens an `NcDialog` modal containing the settings panel.

**Rationale:** A modal provides a clean, focused space for settings that doesn't compete with the sidebar's conversation list. It keeps the sidebar uncluttered and gives a better UX for future expansion of settings.

**Alternative considered:** `NcAppNavigationSettings` (inline collapsible panel in the sidebar). Rejected because it clutters the sidebar and limits space for settings content.

### 2. `localStorage` for preference persistence

**Choice:** Store `talk_browser.hideGroupConversations` as a `"true"/"false"` string in `localStorage`.

**Rationale:** No backend change needed. The preference is cosmetic (conversation filtering) and per-browser is acceptable. Nextcloud's own apps use `localStorage` for similar UI preferences.

**Alternative considered:** `OCA\TalkContentBrowser` user config via `OCP\IConfig::setUserValue`. Rejected because it requires a new API endpoint and PHP changes for a single boolean toggle.

### 3. Filter conversations in `App.vue`, not `ConversationPicker`

**Choice:** Apply the group filter in `App.vue` (computed property) and pass the filtered list to `ConversationPicker` via its existing `:conversations` prop.

**Rationale:** `ConversationPicker` is a pure presentation component — it renders whatever list it receives. Keeping filter logic in the parent preserves this separation.

### 4. Read version and licence from `appinfo/info.xml` via `OCP\App\IAppManager`

**Choice:** Pass app metadata (version, licence) to the frontend via Nextcloud's `OCA.InitialState` mechanism from `PageController`, so the About section reads it at runtime.

**Alternative considered:** Hard-coding the version in the frontend. Rejected because it creates a sync issue — the version would need updating in two places.

**Re-evaluation:** Actually, the simplest approach is to use `__webpack_define__` or the existing build config. Looking at the webpack config, the `@nextcloud/webpack-vue-config` already defines `appVersion` from `package.json`. However, for licence and repo URL, these are only in `info.xml`. A simpler approach: since the app already has `InitialState` loading (the Nextcloud framework injects it), we can add version/licence as initial state in `PageController.php`.

**Final decision:** Add `appVersion` and `appLicence` to `OCP\AppFramework\Http\TemplateResponse` initial state from `PageController`. Read them in the frontend via `loadState()` from `@nextcloud/initial-state`. This keeps the source of truth in `info.xml` / PHP and avoids hard-coding.

### 5. New `SettingsPanel.vue` component

**Choice:** Create a `SettingsPanel.vue` component that encapsulates the settings content (toggle + about section). `App.vue` renders it inside an `NcDialog` modal, opened by a gear-icon `NcButton` in the sidebar's `#footer` slot.

**Rationale:** Keeps `App.vue` from growing further. The settings panel can be tested and extended independently.

## Risks / Trade-offs

- **[Risk] `localStorage` not available in private browsing on some browsers** → Mitigation: Wrap in try/catch; default to showing all conversations if storage fails.
- **[Risk] Adding initial state requires PHP controller change** → Mitigation: Minimal change — two `$this->initialStateService->provideInitialState()` calls in `PageController`. Low risk, well-established Nextcloud pattern.
- **[Trade-off] Group toggle is all-or-nothing** → Users cannot selectively hide individual group conversations. This is intentional for simplicity; per-conversation hiding is a separate feature if needed.
