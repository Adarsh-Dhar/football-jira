# Job catalogue — cross department dependency engine

14 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `occurrences.pending-dispatch` | `occurrences.pending-dispatch` | MINUTE | Dispatch due received occurrences to downstream departments. |
| `occurrences.failed-retry` | `occurrences.failed-retry` | 5 * MINUTE | Requeue failed occurrences for another dispatch attempt. |
| `occurrences.backlog-monitor` | `occurrences.backlog-monitor` | HOUR | Report occurrences received but not dispatched within 1 hour. |
| `event-types.catalog-review` | `event-types.catalog-review` | DAY | Review retired event types still referenced by non-retired dependency rules. |
| `event-types.duplicate-event-key` | `event-types.duplicate-event-key` | DAY | Detect duplicate event_key values within a club's event-type catalog. |
| `dependency-rules.draft-review` | `dependency-rules.draft-review` | DAY | Surface dependency rules stuck in draft for longer than 7 days. |
| `dependency-rules.orphaned-event-type` | `dependency-rules.orphaned-event-type` | DAY | Find active rules with no event type or a retired/missing event type. |
| `dependencies.stale-waiting-review` | `dependencies.stale-waiting-review` | DAY | Identify dependencies waiting longer than 14 days for escalation. |
| `dependencies.blocked-escalation` | `dependencies.blocked-escalation` | HOUR | Report blocked cross-department dependencies needing attention. |
| `dependencies.status-reconciliation` | `dependencies.status-reconciliation` | 6 * HOUR | Summarise dependency status distribution per club for drift detection. |
| `integrations.outbox-dispatch` | `integrations.outbox-dispatch` | MINUTE | Relay pending dep_event_outbox records to registered consumers with retry. |
| `integrations.outbox-health` | `integrations.outbox-health` | 5 * MINUTE | Report dep_event_outbox records pending longer than 5 minutes. |
| `maintenance.audit-retention` | `maintenance.audit-retention` | DAY | Report dep_audit_logs records older than the 90-day retention window. |
| `maintenance.stale-occurrence-review` | `maintenance.stale-occurrence-review` | DAY | Report received occurrences older than 30 days that never dispatched. |

Jobs are defined with `defineDepJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
