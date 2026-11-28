## Context

The Talk Browser Nextcloud app has five list components that display different types of shared content: MediaGallery (images/videos), FileList (documents), AudioList (audio/voice notes), LinkList (URLs), and GenericList (locations, deck cards, etc.). These components were built incrementally, each copy-pasting a common set of logic from the first one created.

Currently, each component independently implements:
- An identical `scrollToItem(id)` method (parseInt, querySelector, scrollIntoView, highlight class + setTimeout)
- An identical `formatDate(timestamp)` method (Date with locale string)
- A near-identical `fileName(item)` / `itemName(item)` method (extract name from messageParameters)
- The same `filtered` computed property pattern (search filter + `sortItems()` call)
- The same `emptyTitle` / `emptyDescription` computed pair (search vs. no-items messaging)
- An identical highlight watcher on `highlightId` + mounted hook
- The same `props` definition (items, loading, loadingMore, hasMore, search, sort, highlightId)
- A copy-pasted `.sr-only` CSS class in each `<style scoped>` block

The project uses Vue 2 with the Options API. There is an existing `talk_browser/src/utils/sort.js` that all components already share.

## Goals / Non-Goals

**Goals:**
- Eliminate all duplicated logic across the five list components via a shared composable/mixin
- Move the `.sr-only` CSS utility to a single global stylesheet
- Maintain identical external behavior (same props, events, rendered output)
- Make it easy to add new list component types in the future

**Non-Goals:**
- Converting components from Options API to Composition API (out of scope, can be done later)
- Changing the template structure or visual design of any component
- Modifying the `sortItems()` utility or the sort/search behavior
- Adding tests (separate follow-up change)
- Refactoring the loading/loadingMore/hasMore template pattern into a shared sub-component (template blocks remain in each component since they have enough per-component variation)

## Decisions

### 1. Vue 2 Mixin over Composition API composable

**Decision:** Use a Vue 2 mixin (`useListBehavior`) rather than a Vue Composition API composable.

**Rationale:** The project runs on Vue 2 with the Options API. While the file is named `useListBehavior.js` (following the composable naming convention for forward compatibility), it will export a mixin object since Vue 2 does not natively support the Composition API without additional plugins. This keeps the change minimal and avoids introducing `@vue/composition-api` as a dependency.

**Alternatives considered:**
- *Vue Composition API plugin*: Would add a dependency and require significant refactoring of every component to `setup()`. Overkill for this change.
- *Renderless base component*: Would require wrapping each list in a parent component and passing data down via scoped slots. More complex with little benefit for shared logic.

### 2. Configurable name extractor and empty state strings

**Decision:** The mixin accepts configuration via a `listBehaviorOptions` data/computed property that each component defines. This provides: `getItemName(item)` function, `emptyNoun` string (e.g., "files", "images or videos"), and `emptyAction` string (e.g., "Share a file in this conversation to see it here").

**Rationale:** The `fileName()` / `itemName()` methods differ slightly per component (different fallback chains), and the empty state messages are component-specific. By parameterizing these, the mixin handles the boilerplate pattern while each component controls its own specifics.

**Alternatives considered:**
- *Override methods in each component*: Mixins allow this natively but it's implicit and fragile. Explicit config is clearer.

### 3. Global `.sr-only` in `utilities.css`

**Decision:** Create `talk_browser/src/assets/utilities.css` containing the `.sr-only` class and import it once in the app entry point (`main.js`).

**Rationale:** The `.sr-only` class is identical across all five components and is a pure accessibility utility with no component-specific behavior. Making it global removes ~55 lines of duplicated CSS (11 lines x 5 components).

**Alternatives considered:**
- *Scoped CSS with `@apply` or SCSS mixin*: Would still duplicate the rule in compiled output. True global is simpler.
- *Import per-component as unscoped*: Works but still means five import statements instead of one.

### 4. Highlight CSS class parameterized per component

**Decision:** The `scrollToItem` method in the mixin accepts a `highlightClass` parameter (defaulting to the BEM-style `<block>__item--highlight`) so each component keeps its own scoped highlight styling.

**Rationale:** The highlight CSS rule uses component-specific BEM class names and the styles are scoped. The mixin only needs to know which class name to add/remove.

## Risks / Trade-offs

- **[Mixin implicit merging]** Vue 2 mixins merge lifecycle hooks and can silently override methods/computed if names collide. **Mitigation:** Use a distinct `listBehaviorOptions` namespace for config; keep mixin-provided properties clearly prefixed or documented; each component's unique methods have unique names already.
- **[Regression risk]** Refactoring five components at once could introduce subtle behavioral differences. **Mitigation:** The mixin code is a direct extraction of existing identical code. Manual testing of each tab (Media, Files, Audio, Links, Other) with search, sort, highlight, and load-more confirms parity.
- **[LinkList filter difference]** LinkList's `filtered` computed searches across `url`, `resolvedTitle`, and `resolvedDescription` rather than just the item name. **Mitigation:** The mixin's `filtered` computed will accept an optional `getSearchFields(item)` function. If provided, it returns an array of strings to search across. Default behavior searches only the item name.
