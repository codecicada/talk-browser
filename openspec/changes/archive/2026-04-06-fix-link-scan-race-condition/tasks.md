## 1. Add generation counter to useSharedItems

- [x] 1.1 Add a `scanGeneration` variable (starting at `0`) inside the `useSharedItems` composable, outside the reactive refs (plain `let` — it doesn't need to be reactive since only internal logic reads it)
- [x] 1.2 Increment `scanGeneration` in `reset()` so that any in-progress `loadLinks()` loop detects the cancellation

## 2. Guard the loadLinks loop

- [x] 2.1 At the start of `loadLinks()`, increment `scanGeneration` and capture the current value into a local `const gen`
- [x] 2.2 Add a generation check at the top of the `while` loop body, before calling `fetchMessages()` — if `gen !== scanGeneration`, return early without modifying state
- [x] 2.3 Add a generation check after the `await fetchMessages()` call returns, before writing to `linkMap` / `items` — if `gen !== scanGeneration`, return early without modifying state

## 3. Fix loading state on cancellation

- [x] 3.1 Ensure the early-return paths from the generation guard do NOT set `loading.value = false` or `loaded.value = true` (the caller that triggered cancellation — `reset()` or a new `load()` — is responsible for the correct state)
- [x] 3.2 Verify that `reset()` already sets `loading.value = false` — confirmed in current code (line 89), no change needed

## 4. Testing and verification

- [x] 4.1 Manual test: open a conversation with many messages, switch to the links tab, then immediately switch conversations — confirm links from the old conversation do not appear
- [x] 4.2 Manual test: rapidly switch between 3+ conversations while the links tab is active — confirm no console errors and only the final conversation's links are displayed
- [x] 4.3 Code review: confirm that non-link tabs (`media`, `file`, `audio`, etc.) are unaffected by the change — they use single-page `fetchSharedItems()` which has no loop

## 5. QA Testing

- [x] 5.1 Build the app (`npm run build`) and sync to the Docker container (`./sync-app.sh`)
- [x] 5.2 Use agent-browser to open the app, switch between conversations rapidly while the Links tab is scanning, and take a screenshot confirming no stale data appears
- [x] 5.3 Use agent-browser to open a single conversation's Links tab and take a screenshot confirming links load correctly
- [x] 5.4 Use agent-browser to switch to a new conversation and take a screenshot confirming the links list resets and begins a fresh scan (empty/loading state visible before new results appear)
- [x] 5.5 Manual check: review agent-browser screenshots and confirm results look correct; verify no console errors were reported

## 6. Version Bump

- [x] 6.1 Bump the patch version in `appinfo/info.xml` (security/bugfix warrants a patch bump)
- [x] 6.2 Ensure `package.json` version matches `appinfo/info.xml`
