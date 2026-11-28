## ADDED Requirements

### Requirement: Lint workflow runs on push and pull request
The CI pipeline SHALL run ESLint (`npm run lint`) on every push to `main` or `master` and on every pull request targeting those branches. The lint job SHALL fail the workflow if any lint errors are found.

#### Scenario: Lint passes on clean code
- **WHEN** a pull request is opened with code that has no ESLint errors
- **THEN** the lint job SHALL pass and report a successful status check

#### Scenario: Lint fails on code with errors
- **WHEN** a pull request is opened with code that contains ESLint errors
- **THEN** the lint job SHALL fail and report a failed status check

#### Scenario: Lint runs on push to main
- **WHEN** code is pushed directly to the `main` branch
- **THEN** the lint job SHALL execute and report its status

### Requirement: Build verification runs on pull requests
The CI pipeline SHALL run the webpack production build (`npm run build`) on every pull request targeting `main` or `master`. The build job SHALL fail the workflow if the build does not complete successfully.

#### Scenario: Build succeeds with valid code
- **WHEN** a pull request is opened with code that compiles successfully
- **THEN** the build job SHALL pass and report a successful status check

#### Scenario: Build fails with invalid code
- **WHEN** a pull request is opened with code that causes a webpack build error
- **THEN** the build job SHALL fail and report a failed status check

### Requirement: Workflows use correct Node.js version
All CI jobs SHALL use Node.js version 20 or later, consistent with the project's `engines` field in `package.json`.

#### Scenario: Node.js version matches project requirements
- **WHEN** any CI job executes
- **THEN** the Node.js runtime version SHALL be 20.x

### Requirement: Workflows operate in the correct working directory
All CI job steps that run npm commands SHALL execute within the `talk_browser/` subdirectory where `package.json` is located.

#### Scenario: npm install runs in subdirectory
- **WHEN** the CI pipeline runs `npm ci`
- **THEN** it SHALL execute in the `talk_browser/` directory and install dependencies from the `talk_browser/package.json`

#### Scenario: lint and build scripts run in subdirectory
- **WHEN** the CI pipeline runs `npm run lint` or `npm run build`
- **THEN** the commands SHALL execute in the `talk_browser/` directory

### Requirement: Lint and build jobs run independently
The lint and build jobs SHALL run in parallel and SHALL NOT depend on each other. A failure in one job SHALL NOT prevent the other job from executing.

#### Scenario: Build runs even if lint fails
- **WHEN** a pull request triggers both the lint and build jobs and the lint job fails
- **THEN** the build job SHALL still execute independently and report its own status
