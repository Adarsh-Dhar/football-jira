# Feedback workflow — nutrition catering management

Route base: `/feedback` under `/modules/nutrition-catering-management`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `feedback.create`
- `feedback.update`

## Events

`nutr.feedback.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
