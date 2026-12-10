# TrainingCompletions workflow — club ethics conduct compliance

Route base: `/training-completions` under `/modules/club-ethics-conduct-compliance`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `training-completions.create`
- `training-completions.update`

## Events

`ethics.training_completions.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
