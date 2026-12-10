# StaffRosters workflow — medical performance coordination

Route base: `/staff-rosters` under `/modules/medical-performance-coordination`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `staff-rosters.create`
- `staff-rosters.update`

## Events

`medp.staff_rosters.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
