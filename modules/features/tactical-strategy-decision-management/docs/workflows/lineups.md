# Lineups workflow — tactical strategy decision management

Route base: `/lineups` under `/modules/tactical-strategy-decision-management`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `confirmed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `TACT_LINEUPS_INVALID_TRANSITION`.

## Actions

- `lineups.approve`
- `lineups.create`
- `lineups.reject`
- `lineups.update`

## Events

`tact.lineups.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
