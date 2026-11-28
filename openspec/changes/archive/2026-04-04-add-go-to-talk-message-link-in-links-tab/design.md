## Context

The Links tab (`LinkList.vue`) renders every link card as a single `<a>` element wrapping the full row. Clicking anywhere on a card opens the external URL in a new tab. The composable (`useSharedItems.js → loadLinks()`) already captures `messageId` and `timestamp` for every link, but the conversation token is not stored on the item — it is only held in `selectedToken` in `App.vue`. There is no affordance to jump back to the Talk message that contained a link.

Nextcloud Talk's web client navigates to a specific message via:
```
/call/{token}#message_{messageId}
```
The `generateUrl` helper from `@nextcloud/router` handles the base path prefix; the fragment is appended manually.

## Goals / Non-Goals

**Goals:**
- Restrict the full-row click to only the title text and the right external-link icon (clicking anywhere else on the card does nothing).
- Add a "Go to message" link in the meta line (next to the date) that opens the Talk conversation at the exact message in a new tab.
- Keep the change minimal — no new API endpoints, no new dependencies, no architectural shifts.

**Non-Goals:**
- Inline message preview or popover.
- Navigating the parent Nextcloud page in the same tab.
- Changing how links are fetched or deduplicated.
- Handling cases where the conversation no longer exists or the message has been deleted (the link will simply land on the conversation root, which is Talk's default behavior).

## Decisions

### 1. Thread `conversationToken` through to link items

**Decision:** Add a `conversationToken` field to each item object in `loadLinks()` inside `useSharedItems.js`. Pass the token value (`tokenRef.value`) at the point items are built.

**Rationale:** The component needs the token to construct the Talk URL. Storing it on the item (rather than passing a separate prop to `LinkList`) keeps the data self-contained and consistent with how other fields (`messageId`, `actorDisplayName`) are already stored on items. The token is available inside `loadLinks(token)` — no additional plumbing needed.

**Alternative considered:** Pass `conversationToken` as a separate prop to `LinkList.vue`. Rejected because it couples the component to knowledge of the parent's state that is already naturally part of the item's origin context.

---

### 2. Decompose the full-row anchor into targeted interactive elements

**Decision:** Replace the single wrapping `<a class="link-list__link">` with a non-interactive `<div class="link-list__link">`. Inside it, wrap only the title `<span>` in an `<a>` (opens external URL) and keep the external-link icon as an `<a>` as well. The thumbnail, description, URL, and meta line are plain text/markup with no click behavior.

**Rationale:** The current design makes the entire card a link, which is semantically overloaded. The user's requirement is that only the title and the right icon open the external URL — everything else should be inert (or host the new Talk link). This decomposition is the most direct way to meet that requirement.

**Alternative considered:** Use `e.stopPropagation()` on inner elements to cancel the outer anchor click. Rejected: having nested interactive elements inside an `<a>` is invalid HTML and causes accessibility issues.

---

### 3. "Go to message" link placement and construction

**Decision:** Add an `<a>` element in the existing `.link-list__meta` span, after the formatted date, separated by a middot (`·`). The href is constructed using `generateUrl('/call/' + item.conversationToken) + '#message_' + item.messageId`. It opens `target="_blank"`.

**Rationale:** The meta line already groups contextual, secondary information (author, date). A "Go to message" action is secondary navigation — it belongs there rather than as a button in the card header. Using a plain anchor keeps the implementation simple and accessible.

---

### 4. No changes to the OG thumbnail click behavior

**Decision:** The thumbnail becomes non-interactive (inside the plain `<div>`, not wrapped in an anchor).

**Rationale:** The thumbnail's purpose is decorative/informational. The clickable title immediately to its right provides the external URL action. Making the thumbnail a separate clickable target would add redundancy and clutter.

## Risks / Trade-offs

- **Talk URL format stability** → The `/call/{token}#message_{messageId}` format is used by Talk's web client. If Talk changes its routing scheme this link will break silently (it will just open the conversation root). Mitigation: this is an accepted risk — the URL format has been stable for years and the alternative (a deep-link API) does not exist.
- **Token not stored on items loaded before this change ships** → Because link data is held in memory (no persistence), all items are rebuilt fresh on each session. No migration is needed.
- **Reduced click target** → Some users may expect the full card to be clickable (current behavior). The title is visually styled as a link (blue, underlined on hover), and the external icon remains clickable, so the affordance is clear.
