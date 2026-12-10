# OrgChanges workflow — club structure hierarchy governance

Route base: `/org-changes` under `/modules/club-structure-hierarchy-governance`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `org-changes.create`
- `org-changes.update`

## Events

`gov.org_changes.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
