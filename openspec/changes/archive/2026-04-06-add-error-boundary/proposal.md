## Why

The Talk Browser app (Vue 2.7) has no global error handling. An uncaught error in any child component propagates to the root and crashes the entire app, leaving users with a white screen and no way to recover without a full page reload.

## What Changes

- Add a `Vue.config.errorHandler` in `main.js` to catch and log uncaught errors globally, preventing silent white-screen crashes.
- Add an `ErrorBoundary` renderless component that uses the `errorCaptured` lifecycle hook to catch rendering errors in its subtree, display a user-friendly fallback message, and offer a "Retry" action to re-mount the failed subtree.
- Wrap the main content area in `App.vue` with the `ErrorBoundary` component so that a crash in any content panel does not take down navigation or the full app shell.

## Capabilities

### New Capabilities
- `error-boundary`: Global error handling and ErrorBoundary component that catches rendering errors, displays a fallback UI, and provides retry functionality.

### Modified Capabilities
<!-- No existing specs to modify -->

## Impact

- **Code**: `talk_browser/src/main.js` (add global error handler), new component `talk_browser/src/components/ErrorBoundary.vue`, `talk_browser/src/App.vue` (wrap content with ErrorBoundary).
- **Dependencies**: None — uses built-in Vue 2.7 `errorCaptured` hook and `Vue.config.errorHandler`.
- **APIs**: No API changes.
- **UX**: Users see a friendly error message with a retry button instead of a blank white screen when a component crashes.
