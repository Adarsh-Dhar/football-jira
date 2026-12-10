# OppositionAnalyses workflow — tactical strategy decision management

Route base: `/opposition-analyses` under `/modules/tactical-strategy-decision-management`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `opposition-analyses.create`
- `opposition-analyses.update`

## Events

`tact.opposition_analyses.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
