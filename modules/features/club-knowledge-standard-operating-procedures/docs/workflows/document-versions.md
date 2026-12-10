# DocumentVersions workflow — club knowledge standard operating procedures

Route base: `/document-versions` under `/modules/club-knowledge-standard-operating-procedures`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `document-versions.create`
- `document-versions.update`

## Events

`sop.document_versions.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
