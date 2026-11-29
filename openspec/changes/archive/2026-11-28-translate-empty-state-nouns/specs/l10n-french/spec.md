## ADDED Requirements

### Requirement: List empty states are full translated sentences
Each list SHALL show its own empty-state title as one translated sentence, never an English word inside a translated template. A list that sets no title SHALL show `No items yet`, French `Aucun élément pour l'instant`.

#### Scenario: Voice notes list is empty in French
- **GIVEN** a French user and an empty voice notes list with no search
- **WHEN** the list renders
- **THEN** the title SHALL be `Aucune note vocale pour l'instant`

#### Scenario: Each list names its own content
- **GIVEN** a French user and empty files, images or videos, audio files and links lists
- **WHEN** each list renders
- **THEN** the titles SHALL be `Aucun fichier pour l'instant`, `Aucune image ni vidéo pour l'instant`, `Aucun fichier audio pour l'instant` and `Aucun lien trouvé pour l'instant`

#### Scenario: List without its own title
- **GIVEN** a French user and a list that sets no empty-state title
- **WHEN** the list is empty
- **THEN** the title SHALL be `Aucun élément pour l'instant`
