# RetirementTransition workflow — player welfare personal support

Route base: `/retirement-transition` under `/modules/player-welfare-personal-support`.

## Lifecycle

Status values (DB CHECK constraint):

`planned` → `active` → `completed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `WELF_RETIREMENT_TRANSITION_INVALID_TRANSITION`.

## Actions

- `retirement-transition.create`
- `retirement-transition.update`

## Events

`welf.retirement_transition.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
