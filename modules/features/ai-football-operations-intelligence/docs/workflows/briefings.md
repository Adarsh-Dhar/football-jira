# Briefings workflow — ai football operations intelligence

Route base: `/briefings` under `/modules/ai-football-operations-intelligence`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `ready`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `AIOPS_BRIEFINGS_INVALID_TRANSITION`.

## Actions

- `briefings.create`
- `briefings.update`

## Events

`aiops.briefings.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
