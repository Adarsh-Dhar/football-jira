# Rules workflow — change impact engine

Route base: `/rules` under `/modules/change-impact-engine`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `disabled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `IMPACT_RULES_INVALID_TRANSITION`.

## Actions

- `rules.approve`
- `rules.create`
- `rules.reject`
- `rules.update`

## Events

`impact.rules.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
