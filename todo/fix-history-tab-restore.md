---
slug: fix-history-tab-restore
title: Restore the saved tab on Back and Forward between conversations
created: 2026-11-28
source: found by fix-app-state-races (PR #22) during code review, left out of its scope; checked in source on main and on the PR #22 and PR #23 branches, and reproduced with a throwaway App.test.js case on the PR #22 branch
---

## Why

Back or Forward between two conversations opens the Overview tab, not the tab
saved in the history entry. It also adds a history entry, so the Forward
button stops working. Both break
`openspec/specs/browser-history-navigation`: "Back button returns to previous
conversation" (restore conversation A *and its tab*), "Forward button
re-applies navigation", and "Popstate restoration does not create a new
history entry".

Steps: open conversation A, switch to the Media tab, select conversation B,
press Back. Expected: A on Media, URL `/apps/talk_browser/{tokenA}/media`.
Actual: A on Overview, URL `/apps/talk_browser/{tokenA}/overview`, and a new
history entry `{ token: A, tab: 'overview' }` replaces B as the Forward entry.

Line numbers are for main at f3f0a53 (`App.vue` is unchanged since 946ce22).
PR #22 (fix-app-state-races) and PR #23 (fix-index-php-deep-links) were open
when this was written. Neither fixes the bug. Both move the lines: on the
PR #22 branch, read `handlePopstate` at 474-484 and the overview reset at
406-410. On the PR #23 branch, read 434-444 and 371-375.

1. **The tab is overwritten.** `handlePopstate`
   (`talk_browser/src/App.vue:440-450`) sets `selectedToken` (line 447), then
   `activeTab` to the saved tab (line 448). The `selectedToken` watcher
   (line 369) runs later, in Vue's pre-flush queue. It sees a real old token
   and forces `activeTab` back to `'overview'` (lines 377-381). That branch is
   meant for a conversation switch from the picker. It cannot tell a popstate
   restore apart from a user switch. Back to a conversation from the base path
   works, because `oldToken` is `null` there. A tab change inside one
   conversation also works, because the `selectedToken` watcher does not run.
2. **The popstate guard has no effect.** `isRestoringFromPopstate`
   (lines 260-262) is set to `true` and back to `false` synchronously inside
   `handlePopstate` (lines 446 and 449). The URL watcher
   (`talk_browser/src/App.vue:416-418`) runs after the handler returns, so it
   always reads `false` and calls `updatePath(..., push = true)`. The guard
   only seemed to work because `updatePath` (lines 247-258) skips the write
   when the path is already the current URL. Once (1) changes the tab, the
   path differs, and `updatePath` calls `pushState` (line 253). After Back,
   that new entry drops B from the Forward stack.

The repro on the PR #22 branch: mount App with `src/api/talk.js` mocked, as in
`talk_browser/tests/js/components/App.test.js`. Select A, set `activeTab` to
`'media'`, select B. Then dispatch
`popstate` with state `{ token: 'A', tab: 'media' }`. Result: `activeTab` is
`'overview'`, and `pushState` was called once with
`{ token: 'A', tab: 'overview' }`.

The existing Playwright flow `talk_browser/tests/e2e/specs/history.spec.js`
only goes Back and Forward between tabs of one conversation, so it misses
this.

## What

- Tests first, failing before the fix:
  - `talk_browser/tests/js/components/App.test.js` (added by PR #22; create it
    from that file's mocks if PR #22 is not merged): "Back from B restores A
    on its saved tab". Select A, switch to `media`, select B, spy on
    `window.history.pushState`, then dispatch `popstate` with
    `{ token: 'A', tab: 'media' }`. Expect `selectedToken` `'A'`, `activeTab`
    `'media'`, path `/apps/talk_browser/A/media`, and no `pushState` call.
    Add the Forward case: from A on `media`, dispatch `popstate` with
    `{ token: 'B', tab: 'file' }`, and expect B on `file`. Add a regression
    case: a picker switch from A on `media` to B still opens B on
    `overview` and pushes exactly one entry.
  - Playwright, in `talk_browser/tests/e2e/specs/history.spec.js`: "back and
    forward between conversations restore each tab". Open conversation A on
    Media, select conversation B, switch B to Files. Press Back twice:
    expect B on Overview, then A on Media. Press Forward twice: expect B on
    Overview, then B on Files, each with the matching URL. The seed
    (`talk_browser/tests/e2e/seed.mjs`) creates one conversation. Note to
    Self, or a second seeded conversation, can be the other one.
- Fix: make the conversation-switch reset skip popstate restores. Options:
  - Make the guard reach the watchers. Keep the flag set until the
    watchers have run (clear it after `nextTick`), or use `flush: 'sync'` on
    the URL watcher. Then skip the overview reset in the `selectedToken`
    watcher while the flag is set.
  - Or move the reset to the user action: reset `activeTab` and
    `highlightId` where the picker changes the conversation (the
    `ConversationPicker` `v-model` at `talk_browser/src/App.vue:6`), not in
    the watcher. Then the watcher only reloads data.
  - Make sure a non-overview tab restored by popstate still loads. The
    `activeTab` watcher (lines 346-352) and the tail of the `selectedToken`
    watcher (lines 402-406) both call `load()` today. After the store
    reset, exactly one of them must call it.
- Spec: no new requirement is needed. The current scenarios already
  describe the right behaviour. Add a scenario to "Popstate events restore
  conversation and tab state" for Back from conversation B to A's
  non-overview tab, and one for Forward to a conversation, so the gap
  stays covered.

## Open questions

- Which fix: a guard that lasts until the watchers flush, or moving the
  overview reset from the watcher to the picker? The second is cleaner but
  touches the `ConversationPicker` wiring and the initial-load path in
  `onMounted` (lines 421-437).
- Should `highlightId` survive a popstate restore? Today any conversation
  change clears it (line 380). A history entry stores only `{ token, tab }`,
  so a highlight cannot come back on Back anyway.
- The spec's "Automatic tab reset on conversation switch does not create an
  extra entry" scenario holds today only because the overview reset happens
  before the URL watcher runs. Whichever fix lands must keep it: one entry
  per picker switch. The regression test above checks this.
- Land after PR #22 and PR #23, which both edit `App.vue` near these lines,
  to avoid a rebase conflict.
