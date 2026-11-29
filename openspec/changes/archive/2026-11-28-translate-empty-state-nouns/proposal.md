# Proposal

**TL;DR**
- Four lists build their empty title from `No {noun} yet` with an English noun.
- French users see the generic "Aucun élément pour l'instant" on every list.
- Each list passes its own translated sentence, already in `fr.json`.

## Why

French nouns carry gender, so no shared template gives correct French. The specific sentences ("Aucune note vocale pour l'instant") sit unused in `fr.json`.

## What Changes

- `listBehaviorOptions.emptyTitle` replaces `emptyNoun` and holds a translated sentence.
- Files, images or videos, audio files, voice notes and links set their own.
- Fallback `No items yet` (`Aucun élément pour l'instant`) replaces `No {noun} yet` in code and catalogues.

## Capabilities

### New Capabilities

### Modified Capabilities
- `l10n-french`: each list's empty state is a full translated sentence.

## Non-goals

- `GenericList.vue`, which already sets full sentences.
- New French wording.

## Impact

`talk_browser/src/`, `l10n/`, `translationfiles/`, `tests/js/`.
