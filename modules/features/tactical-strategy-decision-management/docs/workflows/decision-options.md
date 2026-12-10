# DecisionOptions workflow — tactical strategy decision management

Route base: `/decision-options` under `/modules/tactical-strategy-decision-management`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `decision-options.create`
- `decision-options.update`

## Events

`tact.decision_options.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
