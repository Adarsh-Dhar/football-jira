# Exemptions workflow — player discipline fines behaviour management

Route base: `/exemptions` under `/modules/player-discipline-fines-behaviour-management`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `approved` → `rejected`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `DISC_EXEMPTIONS_INVALID_TRANSITION`.

## Actions

- `exemptions.approve`
- `exemptions.create`
- `exemptions.reject`
- `exemptions.update`

## Events

`disc.exemptions.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
