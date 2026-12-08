# Proposal

- Tabs for types a conversation has nothing of are hidden; Links always stays.
- A new setting hides conversations with nothing shared; off by default.
- No new API: both read the existing share overview.

## Why

Every conversation shows all eight tabs, so users click into empty "No audio files yet" panels to learn a type is empty.

## What Changes

- The tab bar hides a type's tab when the loaded share overview has no items of it.
- Settings gains "Show conversations with nothing shared", checked by default and persisted; unchecking it hides conversations whose overview is empty.

## Non-goals

- Detecting links without scanning chat: the Links tab and links-only conversations are not judged empty.
- Counts or badges on tabs.

## Capabilities

### New Capabilities
- `content-tab-visibility`: which content tabs a conversation shows.

### Modified Capabilities
- `settings-modal`: new toggle and its stored preference.

## Impact

`ContentTabs.vue`, `App.vue`, `SettingsPanel.vue`, `l10n-strings.js`, `l10n/fr.*`; one overview request per conversation when the toggle is off.
