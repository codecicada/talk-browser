## Why

The five list components (MediaGallery, FileList, AudioList, LinkList, GenericList) share extensive copy-pasted logic: identical `scrollToItem()`, `formatDate()`, `fileName()`/`itemName()` methods, the same `filtered` computed with search+sort, duplicate `emptyTitle`/`emptyDescription` patterns, identical highlight watcher + mounted hooks, repeated loading/loadingMore/hasMore template blocks, the same props definition, and a `.sr-only` CSS class duplicated in every `<style scoped>` block. This duplication increases maintenance cost and bug surface — any fix must be applied five times.

## What Changes

- Extract a `useListBehavior` Vue composable (`talk_browser/src/composables/useListBehavior.js`) that encapsulates: shared props definition, `filtered` computation (search + sort), `scrollToItem()`, `formatDate()`, `fileName()`/`itemName()`, highlight watcher + mounted hook, and `emptyTitle`/`emptyDescription` generation.
- Move the `.sr-only` CSS class from each component's `<style scoped>` into a global utility stylesheet (`talk_browser/src/assets/utilities.css`) imported once at the app entry point.
- Refactor all five list components to consume `useListBehavior` instead of duplicating the shared logic.
- Remove the duplicated methods, computed properties, watchers, and CSS from each component, keeping only component-specific logic (e.g., lightbox in MediaGallery, OG metadata in LinkList, audio player in AudioList).

## Capabilities

### New Capabilities
- `list-behavior-composable`: A reusable Vue composable providing shared list logic (filtering, sorting, scrolling, formatting, highlight, empty state) for all Talk Browser list components.

### Modified Capabilities
<!-- No existing spec-level requirements are changing — this is a pure internal refactor. -->

## Impact

- **Code**: All five list components under `talk_browser/src/components/` will be modified. A new `talk_browser/src/composables/` directory and `useListBehavior.js` file will be created. A new `talk_browser/src/assets/utilities.css` will be created and imported in the app entry point.
- **APIs**: No external API changes. Component props and emitted events remain identical.
- **Dependencies**: No new dependencies. Uses existing Vue Options API helpers or Vue 2-compatible mixin/composable pattern.
- **Risk**: Low — purely internal refactor with no behavioral change. Each component retains its own template and component-specific methods.
