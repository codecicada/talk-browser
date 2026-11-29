# Design

## Context

See proposal.md - Why. `useListBehavior.js` computes `emptyTitle` as `t('talk_browser', 'No {noun} yet', { noun })`, where `noun` is an English string from `listBehaviorOptions.emptyNoun`. PR #15 (Decision 3 of `add-route-and-l10n-sync-checks`) translated that key without the noun and named per-list strings as the follow-up. `l10n/fr.json` still holds `No files yet`, `No images or videos yet`, `No audio files yet`, `No voice notes yet` and `No links found yet` from before the lists shared the template. `GenericList.vue` overrides the `emptyTitle` computed with full sentences.

## Decision 1: Full sentences, translated where they are set

**Decision.** `listBehaviorOptions.emptyTitle` holds the finished title, e.g. `t('talk_browser', 'No voice notes yet')`. The mixin returns it as is. The literals sit in the components, so the extraction tool and `l10nSync.test.js` see each one.

**Consequences.** Every list title is correct French. A new list must set its own sentence or get the fallback.

**Alternatives.** *Translated nouns in `No {noun} yet`:* "Aucun {noun}" breaks on feminine nouns ("Aucun note vocale"). *Mixin maps a noun key to a sentence:* moves list-specific strings into shared code.

## Decision 2: Fallback `No items yet` replaces `No {noun} yet`

**Decision.** Without `emptyTitle` the mixin returns `t('talk_browser', 'No items yet')`, French `Aucun élément pour l'instant`. `No {noun} yet` and `emptyNoun` leave the code, the header comment, `.pot`, `.po`, `fr.json` and `fr.js`.

**Consequences.** No placeholder key is left for translators to work around. `GenericList.vue` still passes an `emptyNoun` key that nothing reads; it is out of scope here and harmless.

**Alternatives.** *Keep `No {noun} yet` as fallback:* keeps a key whose French ignores its placeholder.

## Decision 3: Tests read the French result

**Decision.** `useListBehavior.test.js` registers a one-entry French bundle through `@nextcloud/l10n` `register` and checks the fallback is translated. Component tests switch the shared l10n stub to `l10n/fr.json` (new `useTranslations` in `stubs.js`) and check each list's French title.

**Consequences.** The tests fail while a list still renders the generic sentence, which an English-only stub cannot show: `No {noun} yet` with `files` and `No files yet` print the same English.

**Alternatives.** *Spy on `t()` keys:* tests the call, not what users see.
