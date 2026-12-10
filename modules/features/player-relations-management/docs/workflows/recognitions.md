# Recognitions workflow — player relations management

Route base: `/recognitions` under `/modules/player-relations-management`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `recognitions.create`
- `recognitions.update`

## Events

`rel.recognitions.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
