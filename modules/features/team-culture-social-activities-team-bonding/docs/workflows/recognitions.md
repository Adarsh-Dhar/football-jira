# Recognitions workflow — team culture social activities team bonding

Route base: `/recognitions` under `/modules/team-culture-social-activities-team-bonding`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `recognitions.create`
- `recognitions.update`

## Events

`culture.recognitions.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
