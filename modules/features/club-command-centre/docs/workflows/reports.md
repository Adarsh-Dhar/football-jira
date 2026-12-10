# Reports workflow — club command centre

Route base: `/reports` under `/modules/club-command-centre`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `generated` → `failed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CMD_REPORTS_INVALID_TRANSITION`.

## Actions

- `reports.create`
- `reports.update`

## Events

`cmd.reports.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
