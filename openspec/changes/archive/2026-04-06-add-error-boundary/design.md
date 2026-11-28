## Context

The Talk Browser app is a Vue 2.7 Nextcloud application. Currently, `main.js` creates a root Vue instance with no error handling. If any child component throws during rendering, the error propagates uncaught, Vue's reactivity breaks, and the user sees a blank white screen with no recovery path.

Vue 2.7 provides two mechanisms for error handling:
1. `Vue.config.errorHandler` — a global catch-all for errors in component render functions, watchers, and lifecycle hooks.
2. The `errorCaptured` lifecycle hook — allows a parent component to intercept errors from its descendants and optionally stop propagation.

The app already uses `NcEmptyContent` from `@nextcloud/vue` for empty/error states (e.g., conversation loading errors), so a similar pattern can be reused for the error boundary fallback.

## Goals / Non-Goals

**Goals:**
- Prevent white-screen crashes by catching uncaught component errors globally.
- Provide a recoverable in-app error state with a clear fallback UI and retry action.
- Log caught errors to `console.error` for developer diagnostics.

**Non-Goals:**
- Remote error reporting / telemetry (can be added later).
- Catching errors in async code outside Vue's render/lifecycle (e.g., raw `fetch` failures) — those are already handled per-call in the app.
- Error boundaries for navigation sidebar — scope is limited to the main content area initially.

## Decisions

### 1. Global error handler in `main.js`

**Decision:** Set `Vue.config.errorHandler` before creating the root instance to log all uncaught errors to `console.error`.

**Rationale:** This is the last line of defense. Without it, Vue silently swallows some errors in production. Logging ensures developers always see failures. This is a one-line addition with zero risk.

**Alternatives considered:**
- `window.onerror` / `window.addEventListener('unhandledrejection')` — these catch broader errors but don't receive Vue component context (vm, info). The Vue-specific handler is more useful here.

### 2. ErrorBoundary component using `errorCaptured`

**Decision:** Create an `ErrorBoundary.vue` single-file component that uses the `errorCaptured` hook to catch descendant render errors, toggle to a fallback UI, and offer a retry mechanism by re-mounting the default slot via a `key` toggle.

**Rationale:** Vue 2.7 supports `errorCaptured` which returns `false` to stop error propagation. A dedicated component keeps the error-handling concern isolated and reusable. Using a `key` toggle to force re-mount is the standard Vue pattern for retry — it destroys and recreates the child tree cleanly.

**Alternatives considered:**
- Renderless wrapper with scoped slots — adds complexity without benefit since the fallback UI is simple and consistent.
- Higher-order component (HOC) wrapping — less idiomatic in Vue 2 template-based apps and harder to reason about.

### 3. Wrap only `NcAppContent` children, not the full app

**Decision:** Place `ErrorBoundary` inside `App.vue` around the main content area, leaving `NcAppNavigation` unwrapped.

**Rationale:** If navigation crashes, the user can't navigate anyway, so wrapping it adds little value. Wrapping only the content area means sidebar navigation remains functional during a content error, and the user can switch conversations to recover.

## Risks / Trade-offs

- **[Risk] `errorCaptured` does not catch async errors in methods** → Mitigation: This is by design. Async errors (API calls) are already handled with try/catch in the app. The boundary covers rendering/lifecycle errors which are the ones that cause white screens.
- **[Risk] Retry may fail again immediately if the error is deterministic** → Mitigation: The retry re-mounts the component tree. If the error persists (e.g., bad data), the boundary catches it again and shows the fallback. No infinite loop — just repeated fallback display.
- **[Trade-off] Single boundary granularity** → We wrap the entire content area rather than individual sections. This is simpler but means any content error resets the whole panel. Finer-grained boundaries can be added later if needed.
