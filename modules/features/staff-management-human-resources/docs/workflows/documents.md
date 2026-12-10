# Documents workflow — staff management human resources

Route base: `/documents` under `/modules/staff-management-human-resources`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `documents.create`
- `documents.update`

## Events

`hr.documents.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
