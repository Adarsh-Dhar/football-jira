# SquadAlerts workflow — suspension player eligibility management

Route base: `/squad-alerts` under `/modules/suspension-player-eligibility-management`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `acknowledged` → `resolved`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `ELIG_SQUAD_ALERTS_INVALID_TRANSITION`.

## Actions

- `squad-alerts.create`
- `squad-alerts.update`

## Events

`elig.squad_alerts.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
