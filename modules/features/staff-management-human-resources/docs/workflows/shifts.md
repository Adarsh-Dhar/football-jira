# Shifts workflow — staff management human resources

Route base: `/shifts` under `/modules/staff-management-human-resources`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `shifts.create`
- `shifts.update`

## Events

`hr.shifts.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
