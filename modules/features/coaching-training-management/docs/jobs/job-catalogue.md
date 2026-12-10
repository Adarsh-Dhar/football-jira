# Job catalogue — coaching training management

17 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `attendance.missing-session-attendance` | `attendance.missing-session-attendance` | DAY | Past sessions with no attendance records at all. |
| `session-plans.pending-approval` | `session-plans.pending-approval` | HOUR | Draft session plans awaiting approval for upcoming sessions. |
| `session-plans.draft-review` | `session-plans.draft-review` | DAY | Draft session plans older than 7 days. |
| `training-groups.unassigned-coach` | `training-groups.unassigned-coach` | DAY | Active training groups without an assigned coach. |
| `coach-assignments.pending-confirmation` | `coach-assignments.pending-confirmation` | HOUR | Coach assignments still awaiting confirmation. |
| `coach-assignments.unconfirmed-review` | `coach-assignments.unconfirmed-review` | DAY | Assignments unconfirmed for sessions starting within 48 hours. |
| `sessions.upcoming-session-reminder` | `sessions.upcoming-session-reminder` | HOUR | Identify planned sessions scheduled in the next 48 hours. |
| `sessions.unclosed-session-review` | `sessions.unclosed-session-review` | DAY | Flag planned sessions whose date passed without completion. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished coach_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending coach_event_outbox events through the relay. |
| `maintenance.foreign-outbox-drain` | `maintenance.foreign-outbox-drain` | HOUR | Drain sibling-module outboxes (fixtures, injuries) for training-review signals. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `training-programmes.ending-soon` | `training-programmes.ending-soon` | DAY | Active training programmes ending within the next 14 days. |
| `training-programmes.stale-draft` | `training-programmes.stale-draft` | DAY | Draft programmes whose end date already passed. |
| `drills.library-review` | `drills.library-review` | WEEK | Weekly review of drill library coverage by category. |
| `drills.stale-drill-review` | `drills.stale-drill-review` | DAY | Active drills not updated in over 180 days. |
| `development-objectives.review-due` | `development-objectives.review-due` | DAY | Active development objectives with a review date due or past. |

Jobs are defined with `defineCoachJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
