## ADDED Requirements

### Requirement: Vue components have component tests
The JavaScript test suite SHALL mount the Vue components whose behaviour a main spec or a URL guard describes, in a DOM environment, without a running Nextcloud. Non-component tests SHALL keep the `node` environment.

#### Scenario: Component behaviour is pinned
- **GIVEN** `ErrorBoundary`, `LinkList`, `ConversationPicker`, `MediaGallery`, `FileList`, `OverviewPanel` and `SettingsPanel`
- **WHEN** `npm test` runs
- **THEN** each component is mounted by at least one test that checks its main behaviour

#### Scenario: A component regression fails the suite
- **GIVEN** a change that breaks a tested behaviour, such as the ErrorBoundary fallback or the "Go to message" URL
- **WHEN** `npm test` runs
- **THEN** a component test fails and so does the `test-js` check

#### Scenario: Existing tests keep their environment
- **GIVEN** a test file without an environment comment
- **WHEN** `npm test` runs
- **THEN** it runs in the `node` environment
