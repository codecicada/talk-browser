## Context

The Overview tab in the Talk Browser app aggregates shared content (files, media, links, etc.) from a conversation. Each section displays a list of items with an icon, title, and timestamp. Currently all items in the Files section use a single generic CSS class icon (`icon-files-dark`), which renders as a "stack of files" graphic regardless of the actual file type. The Files tab (a separate, full-view component) already correctly uses `OC.MimeType.getIconUrl(mime)` to show per-MIME-type icons. The fix brings the Overview tab's Files section in line with this existing pattern.

## Goals / Non-Goals

**Goals:**
- Display per-MIME-type icons for individual file items in the Overview tab's Files section
- Mirror the existing `mimeIconUrl()` approach from `FileList.vue` in `OverviewPanel.vue`
- Keep all other sections (audio, voice, location, other) unchanged

**Non-Goals:**
- Changing any other section's icon rendering
- Modifying the section heading icon (the `icon-files-dark` for the Files section header remains correct)
- Adding new APIs or fetching additional data

## Decisions

### Use `<img>` with `OC.MimeType.getIconUrl()` for file items only

**Decision**: In the `OverviewPanel.vue` template, conditionally render an `<img>` tag (instead of a `<span>` with CSS class) when `section.id === 'file'`.

**Rationale**: The same pattern (`v-if="section.id === 'media'"`) already exists in the template for the media thumbnail grid. This is the established convention in this component for section-specific rendering. Using `<img>` with a URL source is also how `FileList.vue` renders MIME icons — keeping the approaches consistent.

**Alternative considered**: A computed property that maps section items to icon URLs. Rejected as more complex and unnecessary — a simple method call inline is cleaner.

### Fallback to `/core/img/filetypes/file.svg`

**Decision**: If `OC.MimeType` is unavailable or the MIME type is missing, fall back to the generic file SVG — same as `FileList.vue`.

**Rationale**: Defensive coding; avoids broken image tags in edge cases (e.g., during testing outside Nextcloud context).

## Risks / Trade-offs

- **Risk**: `window.OC.MimeType` is a Nextcloud browser global; not available in unit test environments. → **Mitigation**: Use optional chaining (`window.OC?.MimeType?.getIconUrl(mime)`) with a fallback URL, identical to `FileList.vue`.
- **Trade-off**: The `<img>` element slightly differs from the `<span>` used by other sections. Acceptable because it's gated by `v-if="section.id === 'file'"` and styled with the same `overview__item-icon` class for consistent sizing.
