# MatchOfficials workflow — match officials competition administration

Route base: `/match-officials` under `/modules/match-officials-competition-administration`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `match-officials.create`
- `match-officials.update`

## Events

`comp.match_officials.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
