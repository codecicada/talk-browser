## Why

The Links tab currently wraps each entire link card in an anchor tag, making the whole row open the external URL. Users have no way to navigate back to the original Talk message that contained a link, making it hard to retrieve context. Adding a dedicated "Go to message" action — and restricting the full-row click to only the title and external-link icon — gives users precise, intentional control over where they land.

## What Changes

- The entire link card is **no longer** a single clickable anchor; only the title text and the right-side external-link icon open the external URL in a new tab.
- A new inline action is added next to the date in the meta line: a "Go to message" link that opens a new browser tab navigating directly to the Talk conversation at the specific message.
- The `conversationToken` is threaded through to link items so the Talk message URL can be constructed.

## Capabilities

### New Capabilities

- `go-to-talk-message`: Inline link in the Links tab that opens the Talk conversation at the exact message containing the link, in a new browser tab.

### Modified Capabilities

- (none)

## Impact

- `talk_browser/src/components/LinkList.vue` — restructure the card markup; add "Go to message" anchor in the meta line; restrict external-URL click to title and icon only.
- `talk_browser/src/composables/useSharedItems.js` — include `conversationToken` on each link item so the URL can be constructed in the component.
- `talk_browser/src/App.vue` — pass the selected token when building link items (already held as `selectedToken`).
- No API changes; no new dependencies.
