# CardEvents workflow — suspension player eligibility management

Route base: `/card-events` under `/modules/suspension-player-eligibility-management`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `card-events.create`
- `card-events.update`

## Events

`elig.card_events.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
