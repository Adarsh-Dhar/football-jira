# Expenditure workflow — club events hospitality community engagement

Route base: `/expenditure` under `/modules/club-events-hospitality-community-engagement`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `expenditure.create`
- `expenditure.update`

## Events

`cevent.expenditure.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
