# Job catalogue — injury management rehabilitation

19 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `clearances.pending-review` | `clearances.pending-review` | DAY | Clearance requests pending for more than 3 days. |
| `clearances.stale-pending` | `clearances.stale-pending` | WEEK | Clearance requests pending for more than 14 days. |
| `assessments.upcoming-assessment` | `assessments.upcoming-assessment` | DAY | Assessments scheduled within the next 48 hours. |
| `assessments.stale-assessment` | `assessments.stale-assessment` | DAY | Assessments still 'scheduled' whose scheduled_at has passed. |
| `training-restrictions.expiring-soon` | `training-restrictions.expiring-soon` | DAY | Active training restrictions ending within the next 7 days. |
| `training-restrictions.expired-active` | `training-restrictions.expired-active` | DAY | Restrictions still 'active' past their effective_to date. |
| `rehab-sessions.upcoming-session` | `rehab-sessions.upcoming-session` | DAY | Rehab sessions scheduled within the next 24 hours. |
| `rehab-sessions.missed-detection` | `rehab-sessions.missed-detection` | DAY | Rehab sessions still 'scheduled' whose scheduled_at has passed. |
| `staff-assignments.long-running` | `staff-assignments.long-running` | WEEK | Staff assignments still 'assigned' after 90 days. |
| `treatment-plans.draft-review` | `treatment-plans.draft-review` | DAY | Treatment plans still in draft older than 14 days. |
| `return-to-training.stalled-stage` | `return-to-training.stalled-stage` | DAY | Return-to-training stages in progress for more than 14 days. |
| `injuries.open-injury-review` | `injuries.open-injury-review` | WEEK | Injuries still open (not recovered) with no update in 30 days. |
| `injuries.reinjury-watch` | `injuries.reinjury-watch` | DAY | Players with two or more injuries recorded in the last 12 months. |
| `milestones.overdue-milestone` | `milestones.overdue-milestone` | DAY | Pending milestones whose target date has passed. |
| `availability.expected-return-review` | `availability.expected-return-review` | DAY | Current availability records whose expected return date has passed. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished injury_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending injury_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `reports.stale-request` | `reports.stale-request` | DAY | Report requests still 'requested' older than 7 days. |

Jobs are defined with `defineInjuryJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
