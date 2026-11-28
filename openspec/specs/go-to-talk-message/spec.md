# go-to-talk-message Specification

## Purpose

Defines how a link card in the Links tab opens the external URL only from its title or icon, and offers a link back to the Talk message that shared it.

## Requirements

### Requirement: Link card click is restricted to title and external icon
The entire link card row SHALL NOT be a single clickable element. Only the title text and the external-link icon on the right SHALL open the external URL. Clicking on the thumbnail, description, bare URL display, or meta line SHALL have no navigation effect.

#### Scenario: Clicking the title opens external URL
- **WHEN** a user clicks the title text of a link card
- **THEN** the external URL SHALL open in a new browser tab with `rel="noopener noreferrer"`

#### Scenario: Clicking the external icon opens external URL
- **WHEN** a user clicks the external-link icon (right side of the card)
- **THEN** the external URL SHALL open in a new browser tab with `rel="noopener noreferrer"`

#### Scenario: Clicking the thumbnail does nothing
- **WHEN** a user clicks the OG thumbnail or the fallback link icon
- **THEN** no navigation SHALL occur

#### Scenario: Clicking the meta line area does nothing
- **WHEN** a user clicks anywhere in the meta line area (author, date) other than the "Go to message" link
- **THEN** no navigation SHALL occur

### Requirement: conversationToken is stored on each link item
Each link item produced by `loadLinks()` SHALL include a `conversationToken` field set to the token of the conversation being scanned.

#### Scenario: Token available on every item
- **WHEN** `loadLinks(token)` builds a new link item
- **THEN** the resulting item object SHALL have a `conversationToken` property equal to `token`

#### Scenario: Token available after deduplication
- **WHEN** a URL appears in multiple messages and the item is deduplicated (count incremented)
- **THEN** the `conversationToken` on the existing item SHALL remain unchanged

### Requirement: Go to message link in meta line
Each link card SHALL display an inline "Go to message" anchor in the meta line, positioned after the formatted date and separated by a middot (`·`).

#### Scenario: Go to message link is visible
- **WHEN** a link card is rendered
- **THEN** a "Go to message" link SHALL be visible in the meta line after the date

#### Scenario: Go to message link opens Talk at the correct message
- **WHEN** a user clicks the "Go to message" link
- **THEN** a new browser tab SHALL open at the Talk conversation URL for `item.conversationToken`, anchored to `item.messageId`, using the format `/call/{token}#message_{messageId}`

#### Scenario: Go to message link opens in new tab
- **WHEN** a user clicks the "Go to message" link
- **THEN** it SHALL open with `target="_blank"` and `rel="noopener noreferrer"`
