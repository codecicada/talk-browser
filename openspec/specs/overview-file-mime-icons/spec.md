# overview-file-mime-icons Specification

## Purpose

Defines the per-MIME-type icons shown next to each file in the Overview tab's Files section, matching the Files tab.

## Requirements

### Requirement: Overview Files section shows per-MIME-type icons
The Overview tab's Files section SHALL display a per-MIME-type icon for each file item using `OC.MimeType.getIconUrl(mimetype)`, consistent with the Files tab behavior.

#### Scenario: File item displays MIME icon
- **WHEN** the Overview tab's Files section renders a file item
- **THEN** the item icon SHALL be an `<img>` element whose `src` is the result of `OC.MimeType.getIconUrl(mimetype)` for that file's MIME type

#### Scenario: File item with missing MIME type falls back gracefully
- **WHEN** a file item has no `messageParameters.file.mimetype` value
- **THEN** the icon SHALL fall back to `/core/img/filetypes/file.svg`

#### Scenario: File item with unavailable OC.MimeType falls back gracefully
- **WHEN** `window.OC.MimeType` is not available in the browser context
- **THEN** the icon SHALL fall back to `/core/img/filetypes/file.svg`

#### Scenario: Non-file sections are unaffected
- **WHEN** the Overview tab renders items in sections other than Files (audio, voice, location, other)
- **THEN** those items SHALL continue to display their section icon via CSS class (`section.icon`), unchanged
