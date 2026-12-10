# SuspensionMatches workflow — suspension player eligibility management

Route base: `/suspension-matches` under `/modules/suspension-player-eligibility-management`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `suspension-matches.create`
- `suspension-matches.update`

## Events

`elig.suspension_matches.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
