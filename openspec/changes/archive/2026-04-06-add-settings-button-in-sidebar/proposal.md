## Why

The app has no user-facing settings. Users cannot customize the conversation list (e.g. hide group conversations to focus on 1:1 chats), and there is no way to see what version of the app is running or its licence. Adding a settings entry point in the sidebar gives users control over their experience and provides standard "About" information.

## What Changes

- Add a settings button (gear icon) at the bottom of the `NcAppNavigation` sidebar
- Clicking the button opens a modal dialog with two sections:
  - **View** — a toggle to show/hide group conversations in the conversation list
  - **About** — displays app name, version, licence, and link to the repository
- The group-conversation visibility preference is persisted in `localStorage` so it survives page reloads
- New translatable strings are registered for l10n extraction
- Patch version bump (`1.0.3` → `1.0.4`)

## Capabilities

### New Capabilities
- `settings-modal`: Settings modal with view toggles and about section accessible from the sidebar

### Modified Capabilities

_(none — no existing spec requirements change)_

## Impact

- **Frontend components**: New `SettingsModal.vue` component; modifications to `App.vue` (settings button in sidebar, group filter logic) and `ConversationPicker.vue` (accept filtered list)
- **Dependencies**: Uses existing `@nextcloud/vue` components (`NcAppNavigationSettings`, `NcButton`, `NcModal`/`NcDialog`, `NcCheckboxRadioSwitch`) — no new npm packages
- **l10n**: New translatable strings added to `l10n-strings.js`
- **State**: `localStorage` key `talk_browser.hideGroupConversations` for persisting the toggle
- **Backend**: No PHP changes required
