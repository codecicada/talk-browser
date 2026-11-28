# error-boundary Specification

## Purpose

Defines how Talk Browser catches Vue rendering errors, shows a friendly fallback with a retry action instead of a blank page, and logs what went wrong.

## Requirements

### Requirement: Global Vue error handler
The application SHALL register a `Vue.config.errorHandler` before creating the root Vue instance. The handler SHALL log the error, the component instance, and the lifecycle info string to `console.error`.

#### Scenario: Uncaught component error is logged
- **WHEN** a component throws an uncaught error during rendering or a lifecycle hook
- **THEN** the error, component instance, and info string are logged to `console.error` and the app does not crash with an unhandled exception

### Requirement: ErrorBoundary component catches descendant errors
The application SHALL provide an `ErrorBoundary` Vue component that uses the `errorCaptured` lifecycle hook. When a descendant component throws during rendering or a lifecycle hook, the ErrorBoundary SHALL catch the error, prevent it from propagating to the root, and switch to a fallback UI.

#### Scenario: Child component render error is caught
- **WHEN** a child component inside ErrorBoundary throws an error during rendering
- **THEN** the ErrorBoundary catches the error, stops propagation, and displays the fallback UI instead of the failed child tree

#### Scenario: Error is logged when caught
- **WHEN** the ErrorBoundary catches a descendant error
- **THEN** the error is logged to `console.error` with contextual information

### Requirement: ErrorBoundary displays user-friendly fallback
When the ErrorBoundary is in an error state, it SHALL display a user-friendly message indicating something went wrong, using the existing `NcEmptyContent` component from `@nextcloud/vue` for visual consistency.

#### Scenario: Fallback UI is displayed after error
- **WHEN** the ErrorBoundary has caught an error and is in error state
- **THEN** it displays an `NcEmptyContent` with a descriptive title and a message asking the user to try again

### Requirement: ErrorBoundary provides retry action
The fallback UI SHALL include a "Retry" button. When the user clicks it, the ErrorBoundary SHALL clear the error state and re-mount the child component tree by toggling a component key, giving the children a fresh render cycle.

#### Scenario: User retries after error
- **WHEN** the user clicks the "Retry" button on the fallback UI
- **THEN** the error state is cleared and the child component tree is destroyed and re-created (re-mounted)

#### Scenario: Retry fails again
- **WHEN** the user clicks "Retry" and the re-mounted child tree throws the same error
- **THEN** the ErrorBoundary catches the error again and displays the fallback UI (no infinite loop or crash)

### Requirement: ErrorBoundary wraps main content area
The `App.vue` component SHALL wrap its main content area (inside `NcAppContent`) with the `ErrorBoundary` component. The navigation sidebar (`NcAppNavigation`) SHALL NOT be wrapped, so it remains functional when the content area encounters an error.

#### Scenario: Navigation remains usable after content error
- **WHEN** a component inside the main content area throws a rendering error
- **THEN** the sidebar navigation remains fully functional and the user can switch conversations

#### Scenario: Content error does not crash the app shell
- **WHEN** a component inside ErrorBoundary throws
- **THEN** the `NcContent` app shell, including the navigation, continues to render normally
