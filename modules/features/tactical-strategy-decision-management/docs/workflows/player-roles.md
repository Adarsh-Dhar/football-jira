# PlayerRoles workflow — tactical strategy decision management

Route base: `/player-roles` under `/modules/tactical-strategy-decision-management`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `player-roles.create`
- `player-roles.update`

## Events

`tact.player_roles.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
