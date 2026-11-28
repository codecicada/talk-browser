# app-icon Specification

## Purpose

Defines the Talk Browser navigation icon files that Nextcloud shows in the app
menu and on light backgrounds, and the constraints that keep them rendering
the same everywhere.

## Requirements

### Requirement: App ships a light and a dark navigation icon
The app SHALL ship `img/app.svg` filled white and `img/app-dark.svg` filled black, drawing identical geometry.

#### Scenario: Both icon files are present
- **WHEN** the app's `img/` folder is read
- **THEN** it SHALL contain `app.svg` and `app-dark.svg`

#### Scenario: Fill colours differ, geometry does not
- **WHEN** both files are parsed
- **THEN** `app.svg` SHALL declare fill `#fff` and `app-dark.svg` fill `#000`
- **AND** the path data of the two files SHALL be identical

### Requirement: Navigation icons are a single flat path
Each navigation icon SHALL use a `0 0 24 24` viewBox and draw its glyph as exactly one `<path>` with `fill-rule="evenodd"`, using no `<mask>`, `<filter>`, `<use>`, `<image>` or `<style>` element.

#### Scenario: Icon is one evenodd path
- **WHEN** either icon file is parsed
- **THEN** its root `viewBox` SHALL be `0 0 24 24`
- **AND** it SHALL contain exactly one `<path>`, with `fill-rule="evenodd"`

#### Scenario: Icon uses no indirect rendering
- **WHEN** either icon file is parsed
- **THEN** it SHALL contain no `<mask>`, `<filter>`, `<use>`, `<image>` or `<style>` element
