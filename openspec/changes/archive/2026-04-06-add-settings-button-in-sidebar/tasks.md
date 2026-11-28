## 1. Backend: Provide App Metadata via Initial State

- [x] 1.1 In `PageController::serveSpa()`, add `provideInitialState('app-version', ...)` reading the version from `\OCP\App\IAppManager::getAppVersion(Application::APP_ID)`
- [x] 1.2 Add `provideInitialState('app-licence', 'AGPL-3.0-or-later')` (static string matching `info.xml`)
- [x] 1.3 Add `OCP\App\IAppManager` as a constructor dependency in `PageController`

## 2. Frontend: Create SettingsPanel Component

- [x] 2.1 Create `src/components/SettingsPanel.vue` with a `<div>` containing two sections: "View" and "About"
- [x] 2.2 In the View section, add an `NcCheckboxRadioSwitch` (from `@nextcloud/vue`) labelled "Show group conversations", bound to a `hideGroupConversations` model
- [x] 2.3 In the About section, display app name ("Talk Browser"), version, licence, and a link to the repository (`https://github.com/codecicada/talk_browser`)
- [x] 2.4 Read `app-version` and `app-licence` from `@nextcloud/initial-state` via `loadState('talk_browser', 'app-version')` and `loadState('talk_browser', 'app-licence')`
- [x] 2.5 Emit `update:hide-group-conversations` event (kebab-case for Vue 2 compatibility) when the toggle changes

## 3. Frontend: Integrate Settings Modal into App.vue

- [x] 3.1 Import `NcButton` and `NcDialog` from `@nextcloud/vue` and `SettingsPanel` in `App.vue`
- [x] 3.2 Add a gear-icon `NcButton` in the `#footer` slot of `NcAppNavigation` that toggles `showSettingsModal`
- [x] 3.3 Add `NcDialog` (with `name="Settings"`, `size="normal"`) wrapping `SettingsPanel`, controlled by `showSettingsModal` ref
- [x] 3.4 Add `hideGroupConversations` reactive state to `App.vue` setup, initialised from `localStorage.getItem('talk_browser.hideGroupConversations') === 'true'` (default `false`, wrapped in try/catch)
- [x] 3.5 Add a computed `filteredConversations` that filters out conversations with type 2 (GROUP) and 3 (PUBLIC) when `hideGroupConversations` is `true`
- [x] 3.6 Pass `filteredConversations` to `ConversationPicker` instead of the raw `conversations` list
- [x] 3.7 Bind `hideGroupConversations` to `SettingsPanel` and handle the `update:hide-group-conversations` event by writing to `localStorage` (wrapped in try/catch)

## 4. Translation Strings

- [x] 4.1 Wrap all new user-facing strings in `SettingsPanel.vue` with `t('talk_browser', ...)`
- [x] 4.2 Add corresponding `t()` calls to `src/l10n-strings.js` for extraction (e.g. "Settings", "View", "Show group conversations", "About", "Version", "Licence", "View on GitHub")

## 5. Lint Check

- [x] 5.1 Run `npm run lint` and verify no new lint errors are introduced

## 6. QA Testing

- [x] 6.1 Build the app (`npm run build`) and sync to the Docker container (`./sync-app.sh`)
- [x] 6.2 Verify the gear button appears at the bottom of the sidebar and opens a modal on click
- [x] 6.3 Verify the "Show group conversations" toggle hides/shows group conversations in the list
- [x] 6.4 Verify the preference persists after a page reload
- [x] 6.5 Verify the About section shows the correct version, licence, and repository link
- [x] 6.6 Verify the modal closes properly via X button

## 7. Version Bump

- [x] 7.1 Bump the patch version in `appinfo/info.xml` (`1.0.3` → `1.0.4`)
- [x] 7.2 Update `package.json` version to match (`1.0.4`)
