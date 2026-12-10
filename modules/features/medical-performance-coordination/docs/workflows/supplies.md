# Supplies workflow — medical performance coordination

Route base: `/supplies` under `/modules/medical-performance-coordination`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `supplies.create`
- `supplies.update`

## Events

`medp.supplies.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
