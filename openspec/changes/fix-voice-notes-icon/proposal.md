# Proposal

**TL;DR**
- The Voice notes tab shows no icon.
- It uses `icon-microphone`, which Nextcloud core does not define; the app ships no icon CSS of its own.
- Deck card items have the same defect with `icon-deck`.

## Why

An `icon-*` class that core does not define renders an empty box. Users see a blank tab and blank Deck card rows.

## What Changes

- Voice notes use `icon-audio` (core's microphone glyph) in the tab bar and the list.
- Deck card items use `icon-category-organization`.
- A test fails if any `icon-*` class in `src/` is not a core icon on Nextcloud 29 and 32.

## Non-goals

- Shipping the app's own icon CSS or SVGs.
- Moving to `NcIconSvgWrapper` or Material Design icons.

## Capabilities

### New Capabilities
- `core-icon-classes`: every icon class the app sets is one Nextcloud core defines.

### Modified Capabilities
None.

## Impact

`src/constants.js`, `src/components/AudioList.vue`, `src/components/GenericList.vue`, one JS test and its fixture.
