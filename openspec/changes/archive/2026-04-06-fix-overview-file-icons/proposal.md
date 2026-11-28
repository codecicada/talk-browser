## Why

The Overview tab's Files section displays a generic "stack of files" icon (`icon-files-dark`) for every file item, regardless of file type. This is inconsistent with the Files tab, which already shows per-MIME-type icons (e.g., PDF, image, spreadsheet icons), making it harder for users to identify file types at a glance.

## What Changes

- In `OverviewPanel.vue`, replace the generic `section.icon` CSS class span with a per-MIME-type `<img>` icon for the `file` section items only.
- Add a `mimeIconUrl(item)` method to `OverviewPanel.vue` using `OC.MimeType.getIconUrl()`, mirroring the existing implementation in `FileList.vue`.
- All other sections (audio, voice, location, other) continue using their existing `section.icon` CSS class approach unchanged.

## Capabilities

### New Capabilities

- `overview-file-mime-icons`: Display per-MIME-type file icons in the Overview tab's Files section, consistent with the Files tab behavior.

### Modified Capabilities

<!-- No existing spec-level requirements are changing -->

## Impact

- **File modified**: `talk_browser/src/components/OverviewPanel.vue` — template and methods section
- **Reference**: `talk_browser/src/components/FileList.vue` — `mimeIconUrl()` method to mirror
- **No API changes**: The fix uses existing data already present in `messageParameters.file.mimetype`
- **No new dependencies**: Uses the existing `window.OC.MimeType.getIconUrl()` browser global
