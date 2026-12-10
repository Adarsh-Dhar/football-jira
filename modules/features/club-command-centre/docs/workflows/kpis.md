# Kpis workflow — club command centre

Route base: `/kpis` under `/modules/club-command-centre`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `archived`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CMD_KPIS_INVALID_TRANSITION`.

## Actions

- `kpis.create`
- `kpis.update`

## Events

`cmd.kpis.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
