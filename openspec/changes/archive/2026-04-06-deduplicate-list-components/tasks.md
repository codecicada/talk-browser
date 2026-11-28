## 1. Global CSS Utility

- [x] 1.1 Create `talk_browser/src/assets/utilities.css` with the `.sr-only` class (absolute position, 1px dimensions, overflow hidden, clip rect, whitespace nowrap, border 0)
- [x] 1.2 Import `utilities.css` in the app entry point (`talk_browser/src/main.js`) so the class is available globally

## 2. Create useListBehavior Mixin

- [x] 2.1 Create `talk_browser/src/composables/useListBehavior.js` exporting a Vue 2 mixin object
- [x] 2.2 Define shared props in the mixin: `items`, `loading`, `loadingMore`, `hasMore`, `search`, `sort`, `highlightId` with correct types and defaults
- [x] 2.3 Implement `filtered` computed property that filters items by `search` (case-insensitive) using `getItemName` or optional `getSearchFields` from `listBehaviorOptions`, and sorts via `sortItems()`
- [x] 2.4 Implement `formatDate(timestamp)` method returning locale-formatted date string with `{ year: 'numeric', month: 'short', day: 'numeric' }`
- [x] 2.5 Implement `getItemName(item)` method with default extraction from `messageParameters.file.name` / `messageParameters.object.name` / `'Unknown'`, overridable via `listBehaviorOptions.getItemName`
- [x] 2.6 Implement `scrollToItem(id)` method: parseInt safety check, querySelector by `data-id`, scrollIntoView smooth/center, add highlight class (from `listBehaviorOptions.highlightClass`), remove after 2000ms
- [x] 2.7 Implement `highlightId` watcher and `mounted` hook that call `scrollToItem` on `$nextTick` when highlightId is truthy
- [x] 2.8 Implement `emptyTitle` and `emptyDescription` computed properties using `listBehaviorOptions.emptyNoun` and `listBehaviorOptions.emptyAction` for the no-search case, and the standard search-miss messages for the search case

## 3. Refactor MediaGallery.vue

- [x] 3.1 Import and add `useListBehavior` mixin to MediaGallery.vue
- [x] 3.2 Define `listBehaviorOptions` with `highlightClass: 'media-gallery__item--highlight'`, custom `getItemName` (file.name / object.name / 'Unknown'), `emptyNoun: 'images or videos'`, and `emptyAction`
- [x] 3.3 Remove duplicated props, `filtered` computed, `emptyTitle`/`emptyDescription` computed, `formatDate`, `fileName`, `scrollToItem`, highlight watcher, and mounted hook
- [x] 3.4 Remove `.sr-only` from `<style scoped>`
- [x] 3.5 Update template to use `getItemName` instead of `fileName` (or alias `fileName` to `getItemName` locally)

## 4. Refactor FileList.vue

- [x] 4.1 Import and add `useListBehavior` mixin to FileList.vue
- [x] 4.2 Define `listBehaviorOptions` with `highlightClass: 'file-list__item--highlight'`, custom `getItemName` (file.name / object.name / 'Unknown file'), `emptyNoun: 'files'`, and `emptyAction`
- [x] 4.3 Remove duplicated props, `filtered`, `emptyTitle`/`emptyDescription`, `formatDate`, `fileName`, `scrollToItem`, highlight watcher, and mounted hook
- [x] 4.4 Remove `.sr-only` from `<style scoped>`

## 5. Refactor AudioList.vue

- [x] 5.1 Import and add `useListBehavior` mixin to AudioList.vue
- [x] 5.2 Define `listBehaviorOptions` with `highlightClass: 'audio-list__item--highlight'`, custom `getItemName` (file.name / 'Audio'), and dynamic `emptyNoun`/`emptyAction` based on `isVoice` prop
- [x] 5.3 Provide custom `getSearchFields` that searches item name and `actorDisplayName`
- [x] 5.4 Remove duplicated props (keep `isVoice`), `filtered`, `emptyTitle`/`emptyDescription`, `formatDate`, `fileName`, `scrollToItem`, highlight watcher, and mounted hook
- [x] 5.5 Remove `.sr-only` from `<style scoped>`

## 6. Refactor LinkList.vue

- [x] 6.1 Import and add `useListBehavior` mixin to LinkList.vue
- [x] 6.2 Define `listBehaviorOptions` with `highlightClass: 'link-list__item--highlight'`, custom `getItemName` (delegates to `resolvedTitle`), `emptyNoun: 'links found'`, and `emptyAction`
- [x] 6.3 Provide custom `getSearchFields` that returns `[item.url, resolvedTitle(item), resolvedDescription(item)]`
- [x] 6.4 Remove duplicated props (keep LinkList does not have `loadingMore`/`hasMore` — verify and keep any unique props), `filtered`, `emptyTitle`/`emptyDescription`, `formatDate`, `scrollToItem`, highlight watcher, and mounted hook
- [x] 6.5 Remove `.sr-only` from `<style scoped>`

## 7. Refactor GenericList.vue

- [x] 7.1 Import and add `useListBehavior` mixin to GenericList.vue
- [x] 7.2 Define `listBehaviorOptions` with `highlightClass: 'generic-list__item--highlight'`, custom `getItemName` (object.name / file.name / 'Item'), dynamic `emptyNoun`/`emptyAction` based on `objectType` prop
- [x] 7.3 Provide custom `getSearchFields` that searches item name and `actorDisplayName`
- [x] 7.4 Remove duplicated props (keep `objectType`), `filtered`, `emptyTitle`/`emptyDescription`, `formatDate`, `itemName`, `scrollToItem`, highlight watcher, and mounted hook
- [x] 7.5 Remove `.sr-only` from `<style scoped>`

## 8. Verification

- [x] 8.1 Run the build (`npm run build` or equivalent) and confirm no compilation errors
- [x] 8.2 Manually verify each tab (Media, Files, Audio/Voice, Links, Other) renders correctly with search, sort, highlight-scroll, and load-more functionality intact

## 9. QA Testing

- [x] 9.1 Build the app (`npm run build`) and sync to the Docker container (`./sync-app.sh`)
- [x] 9.2 Test each tab (Media, Files, Audio, Links, Other) and verify items display correctly
- [x] 9.3 Test search filtering on each tab
- [x] 9.4 Test sort options on each tab
- [x] 9.5 Test highlight scrolling by clicking an item in the Overview panel
- [x] 9.6 Verify empty states display correctly when a conversation has no items for a tab
- [x] 9.7 Run `npm run lint` and verify no linting errors

## 10. Version Bump

- [x] 10.1 Bump the version in `appinfo/info.xml` (increment patch, minor, or major as appropriate for this change)
- [x] 10.2 Ensure `package.json` version matches `appinfo/info.xml`
