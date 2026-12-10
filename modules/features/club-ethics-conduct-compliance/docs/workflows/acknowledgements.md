# Acknowledgements workflow — club ethics conduct compliance

Route base: `/acknowledgements` under `/modules/club-ethics-conduct-compliance`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `acknowledgements.create`
- `acknowledgements.update`

## Events

`ethics.acknowledgements.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
