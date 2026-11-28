## 1. Global Error Handler

- [x] 1.1 Add `Vue.config.errorHandler` in `talk_browser/src/main.js` before the `new Vue()` call that logs the error, component instance, and info string to `console.error`

## 2. ErrorBoundary Component

- [x] 2.1 Create `talk_browser/src/components/ErrorBoundary.vue` with a `data` property `hasError` (boolean) and a `renderKey` (number) for forcing re-mounts
- [x] 2.2 Implement the `errorCaptured` lifecycle hook that sets `hasError = true`, logs the error to `console.error`, and returns `false` to stop propagation
- [x] 2.3 Add the fallback UI using `NcEmptyContent` with a descriptive title, message, and error icon, shown when `hasError` is `true`
- [x] 2.4 Add a "Retry" button in the fallback UI that resets `hasError` to `false` and increments `renderKey` to force re-mount of the default slot
- [x] 2.5 Render the default slot with a `:key="renderKey"` binding so that incrementing the key destroys and re-creates the child tree

## 3. App Integration

- [x] 3.1 Import `ErrorBoundary` in `talk_browser/src/App.vue`
- [x] 3.2 Wrap the main content area inside `NcAppContent` with the `ErrorBoundary` component, keeping `NcAppNavigation` outside the boundary

## 4. Verification

- [x] 4.1 Manually verify that the app builds without errors (`npm run build` or equivalent)
- [x] 4.2 Verify that a simulated component error in the content area shows the fallback UI instead of a white screen
- [x] 4.3 Verify that clicking "Retry" re-mounts the content and the sidebar navigation remains functional during an error state

## 5. QA Testing

- [x] 5.1 Build the app (`npm run build`) and sync to the Docker container (`./sync-app.sh`)
- [x] 5.2 Verify the app loads and works normally (error boundary is transparent when no errors)
- [x] 5.3 Temporarily introduce a rendering error in a child component and verify the error boundary shows the fallback UI
- [x] 5.4 Click the retry button and verify the component recovers
- [x] 5.5 Verify the navigation sidebar remains functional when an error occurs in the content area

## 6. Version Bump

- [x] 6.1 Bump the version in `appinfo/info.xml` (increment patch, minor, or major as appropriate for this change)
- [x] 6.2 Ensure `package.json` version matches `appinfo/info.xml`
