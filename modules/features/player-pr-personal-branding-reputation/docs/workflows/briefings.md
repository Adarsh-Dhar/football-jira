# Briefings workflow — player pr personal branding reputation

Route base: `/briefings` under `/modules/player-pr-personal-branding-reputation`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `briefings.create`
- `briefings.update`

## Events

`ppr.briefings.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
