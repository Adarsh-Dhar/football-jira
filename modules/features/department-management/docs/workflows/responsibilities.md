# Responsibilities workflow — department management

Route base: `/responsibilities` under `/modules/department-management`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `responsibilities.create`
- `responsibilities.update`

## Events

`dept.responsibilities.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
