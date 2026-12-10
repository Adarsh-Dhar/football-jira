# GovernanceCalendar workflow — club structure hierarchy governance

Route base: `/governance-calendar` under `/modules/club-structure-hierarchy-governance`.

## Lifecycle

Status values (DB CHECK constraint):

`upcoming` → `done` → `overdue`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `GOV_GOVERNANCE_CALENDAR_INVALID_TRANSITION`.

## Actions

- `governance-calendar.create`
- `governance-calendar.update`

## Events

`gov.governance_calendar.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
