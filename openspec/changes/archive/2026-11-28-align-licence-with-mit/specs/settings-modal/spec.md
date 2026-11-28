## MODIFIED Requirements

### Requirement: About section displays app metadata
The settings panel SHALL include an "About" section that displays the app name, version number, licence, and a link to the repository. The licence SHALL be the one in the repository's `LICENSE` file, and `appinfo/info.xml` SHALL declare the same licence.

#### Scenario: About section shows correct metadata
- **WHEN** the user opens the settings modal
- **THEN** the About section SHALL display:
  - The app name ("Talk Browser")
  - The current version number (read from server-provided initial state)
  - The licence ("MIT")
  - A clickable link to the repository

#### Scenario: Version reflects appinfo/info.xml
- **WHEN** the app version is bumped in `appinfo/info.xml`
- **THEN** the About section SHALL display the updated version without any frontend code changes

#### Scenario: Licence matches LICENSE
- **GIVEN** the repository `LICENSE` file is the MIT License
- **WHEN** the licence check runs
- **THEN** `appinfo/info.xml` `<licence>` SHALL be `MIT`
- **AND** the `app-licence` initial state provided by `PageController` SHALL be `MIT`
