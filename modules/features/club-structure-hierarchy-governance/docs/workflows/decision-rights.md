# DecisionRights workflow — club structure hierarchy governance

Route base: `/decision-rights` under `/modules/club-structure-hierarchy-governance`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `decision-rights.create`
- `decision-rights.update`

## Events

`gov.decision_rights.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
