# WorkloadAlerts workflow — player performance sports science

Route base: `/workload-alerts` under `/modules/player-performance-sports-science`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `acknowledged` → `resolved`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `PERF_WORKLOAD_ALERTS_INVALID_TRANSITION`.

## Actions

- `workload-alerts.create`
- `workload-alerts.update`

## Events

`perf.workload_alerts.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
