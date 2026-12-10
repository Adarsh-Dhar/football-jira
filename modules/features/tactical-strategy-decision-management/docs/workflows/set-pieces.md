# SetPieces workflow — tactical strategy decision management

Route base: `/set-pieces` under `/modules/tactical-strategy-decision-management`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `set-pieces.create`
- `set-pieces.update`

## Events

`tact.set_pieces.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
