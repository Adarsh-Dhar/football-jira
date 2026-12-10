# Categories workflow — player discipline fines behaviour management

Route base: `/categories` under `/modules/player-discipline-fines-behaviour-management`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `retired`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `DISC_CATEGORIES_INVALID_TRANSITION`.

## Actions

- `categories.create`
- `categories.update`

## Events

`disc.categories.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
