# FinancialEducation workflow — player welfare personal support

Route base: `/financial-education` under `/modules/player-welfare-personal-support`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `financial-education.create`
- `financial-education.update`

## Events

`welf.financial_education.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
