## 1. Data Layer — Thread conversationToken onto link items

- [x] 1.1 In `talk_browser/src/composables/useSharedItems.js`, add `conversationToken: token` to the new link item object created inside `loadLinks()` (the `else` branch of `linkMap.value.has(url)`)

## 2. LinkList.vue — Restructure card markup

- [x] 2.1 Replace the wrapping `<a class="link-list__link">` with a `<div class="link-list__link">` (remove `href`, `target`, `rel` from the outer element)
- [x] 2.2 Wrap only the title `<span class="link-list__title">` content in an `<a>` that carries `:href="safeUrl(item.url) || '#'"`, `target="_blank"`, and `rel="noopener noreferrer"`; preserve the existing title and count badge content inside it
- [x] 2.3 Convert the external-link icon (`<span class="icon-external link-list__open-icon">`) into an `<a>` with the same external URL `href`, `target="_blank"`, `rel="noopener noreferrer"`, and an accessible `aria-label` (e.g., "Open link in new tab")
- [x] 2.4 Leave the thumbnail (`<img>` / fallback `<svg>`), description, bare URL, and meta spans as non-interactive elements (no `href`)

## 3. LinkList.vue — Add "Go to message" link in meta line

- [x] 3.1 In the `<span class="link-list__meta">` section, after the formatted date, add a middot separator and an `<a>` element that opens the Talk message URL in a new tab
- [x] 3.2 Construct the href as `generateUrl('/apps/spreed') + '#/conversation/' + item.conversationToken + '?message=' + item.messageId`; `generateUrl` is already imported from `@nextcloud/router`
- [x] 3.3 Set `target="_blank"` and `rel="noopener noreferrer"` on the "Go to message" anchor
- [x] 3.4 Add a translated label via `t('talk_browser', 'Go to message')` for the link text

## 4. Styles — Update CSS for restructured markup

- [x] 4.1 Update `.link-list__link` styles so `cursor: default` is set on the wrapper `div` (the outer div should not show pointer cursor for the non-interactive area)
- [x] 4.2 Ensure the title anchor and external-icon anchor each get `cursor: pointer` and appropriate hover/focus styles (color, underline) consistent with the existing link styling
- [x] 4.3 Style the "Go to message" anchor in the meta line to match the secondary text style (small font, muted color) with underline/color on hover
- [x] 4.4 Ensure the wrapper `div` no longer has the `:hover` background applied by default — apply it only when hovering the non-anchor areas, or keep it as a subtle hover on the whole row for visual consistency (choose the simpler approach)
