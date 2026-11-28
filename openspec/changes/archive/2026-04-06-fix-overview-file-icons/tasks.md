## 1. Implementation

- [x] 1.1 Add `mimeIconUrl(item)` method to `OverviewPanel.vue` using `OC.MimeType.getIconUrl()` with fallback to `/core/img/filetypes/file.svg`
- [x] 1.2 Update the file item icon in `OverviewPanel.vue` template: replace generic `<span :class="['overview__item-icon', section.icon]">` with conditional rendering — `<img>` for `section.id === 'file'`, `<span>` with CSS class for all other sections

## 2. Build & Verify

- [x] 2.1 Run `npm run build` in `talk_browser/` and confirm no errors
- [x] 2.2 Sync to Docker with `./sync-app.sh`
- [x] 2.3 QA: open conversation with files, verify Overview tab Files section shows per-MIME-type icons (PDF, image, etc.)
- [x] 2.4 QA: verify other sections (audio, voice, location) still show their original CSS class icons unchanged
