# FineFundEntries workflow — player discipline fines behaviour management

Route base: `/fine-fund-entries` under `/modules/player-discipline-fines-behaviour-management`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `fine-fund-entries.create`
- `fine-fund-entries.update`

## Events

`disc.fine_fund_entries.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
