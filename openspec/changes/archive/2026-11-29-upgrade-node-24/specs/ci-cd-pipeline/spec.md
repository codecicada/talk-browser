# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: Workflows use Node.js 20`
- TO: `### Requirement: Workflows use the Node.js version in .nvmrc`

## MODIFIED Requirements

### Requirement: Workflows use the Node.js version in .nvmrc
Every CI job that runs npm SHALL use the Node.js version named in the root `.nvmrc`. That version SHALL be 24, consistent with the `engines` field in `talk_browser/package.json`.

#### Scenario: Node.js version
- **WHEN** a job runs `npm ci`
- **THEN** the Node.js runtime SHALL be 24.x

#### Scenario: One version source
- **GIVEN** the root `.nvmrc` names a Node.js version
- **WHEN** any workflow sets up Node.js
- **THEN** it SHALL read that version from `.nvmrc`, not from a version written in the workflow

## ADDED Requirements

### Requirement: Actions run on a supported Node.js runtime
Every action a workflow uses SHALL target a Node.js runtime that GitHub Actions has not deprecated.

#### Scenario: No runtime deprecation warning
- **WHEN** a CI or E2E workflow run completes
- **THEN** none of its jobs SHALL carry a Node.js deprecation annotation
