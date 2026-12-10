# TrainingRecords workflow — staff management human resources

Route base: `/training-records` under `/modules/staff-management-human-resources`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `training-records.create`
- `training-records.update`

## Events

`hr.training_records.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
