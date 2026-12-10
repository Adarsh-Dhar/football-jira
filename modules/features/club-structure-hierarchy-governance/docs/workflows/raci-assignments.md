# RaciAssignments workflow — club structure hierarchy governance

Route base: `/raci-assignments` under `/modules/club-structure-hierarchy-governance`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `raci-assignments.create`
- `raci-assignments.update`

## Events

`gov.raci_assignments.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
