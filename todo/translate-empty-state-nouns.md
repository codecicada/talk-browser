---
slug: translate-empty-state-nouns
title: Give French users full empty-state sentences again
created: 2026-11-28
source: test batch of 2026-11-28; found by add-route-and-l10n-sync-checks (PR #15), checked in source on main after PR #15 merged
---

## Why

Four list components build their empty-state title from one shared template.
`talk_browser/src/composables/useListBehavior.js:65-66` does:

```js
const noun = options.emptyNoun || 'items'
return t('talk_browser', 'No {noun} yet', { noun })
```

and each list passes a plain English noun:

- `talk_browser/src/components/FileList.vue:90`: `emptyNoun: 'files'`
- `talk_browser/src/components/MediaGallery.vue:164`: `emptyNoun: 'images or videos'`
- `talk_browser/src/components/AudioList.vue:113`: `emptyNoun: isVoice ? 'voice notes' : 'audio files'`
- `talk_browser/src/components/LinkList.vue:149`: `emptyNoun: 'links found'`

Until PR #15, `No {noun} yet` had no French entry, so French users saw the
whole title in English ("No voice notes yet"). PR #15 added one that drops the
noun on purpose, because the noun is English:
`"No {noun} yet" : "Aucun élément pour l'instant"`
(`talk_browser/l10n/fr.json:15`). French users now get French, but a generic
"no items" sentence on every list.

`fr.json` still holds the specific French sentences from before commit
`971368f` (deduplicate-list-components) moved the lists to the shared
template: "No voice notes yet" -> "Aucune note vocale pour l'instant"
(`talk_browser/l10n/fr.json:16`), and the same for audio files (17), files
(34), links (46) and images or videos (54). No code calls them any more.

`GenericList.vue` is not affected: it overrides `emptyTitle` with full strings
(`talk_browser/src/components/GenericList.vue:114-122`).

## What

- Give each list its own full empty-state title, translated where it is set,
  for example an `emptyTitle` option in `listBehaviorOptions` holding
  `t('talk_browser', 'No voice notes yet')`. This reuses the French sentences
  already in `fr.json`.
- Keep `No {noun} yet` only as the fallback when a list sets no title, or
  remove it with its `.po`/`.pot`/`fr.json`/`fr.js` entries.
- Update the `useListBehavior.js` header comment (`emptyNoun`, line 15).
- Tests: extend `talk_browser/tests/js/useListBehavior.test.js` (it checks
  the empty-state titles today) and the list component tests in
  `talk_browser/tests/js/components/`, so each list returns its own title. `talk_browser/tests/js/l10nSync.test.js`
  then confirms each literal has a French entry.

## Open questions

- Full strings per list (simpler, best French), or translated nouns into
  `No {noun} yet`? French nouns carry gender ("Aucun fichier", "Aucune note
  vocale"), so a shared template gives wrong French. Full strings are the
  likely answer.
- Spec home: a MODIFIED requirement in `l10n-french`, or a new requirement
  for list empty states?
- PR #15's design.md (Decision 3) already names this as its follow-up; read
  it before proposing.
