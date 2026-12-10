# SanctionNotifications workflow — player discipline fines behaviour management

Route base: `/sanction-notifications` under `/modules/player-discipline-fines-behaviour-management`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `sanction-notifications.create`
- `sanction-notifications.update`

## Events

`disc.sanction_notifications.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
