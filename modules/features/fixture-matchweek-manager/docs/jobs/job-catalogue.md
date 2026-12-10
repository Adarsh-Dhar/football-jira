# Job catalogue — fixture matchweek manager

18 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `match-reports.missing-final` | `match-reports.missing-final` | DAY | Played fixtures without a final match report. |
| `match-reports.draft-review` | `match-reports.draft-review` | DAY | Draft match reports older than 7 days. |
| `competitions.calendar-review` | `competitions.calendar-review` | WEEK | Weekly review of active competitions and fixture coverage. |
| `competitions.season-rollover-review` | `competitions.season-rollover-review` | DAY | Flag completed competitions awaiting archival review. |
| `kickoff-changes.pending-review` | `kickoff-changes.pending-review` | HOUR | Kickoff change proposals awaiting confirmation. |
| `kickoff-changes.stale-proposal` | `kickoff-changes.stale-proposal` | DAY | Proposed kickoff changes older than 72 hours. |
| `matchweeks.upcoming-matchweek` | `matchweeks.upcoming-matchweek` | DAY | Identify matchweeks starting within the next 7 days. |
| `matchweeks.unclosed-matchweek` | `matchweeks.unclosed-matchweek` | DAY | Flag matchweeks past their end date still in planning/active. |
| `matchweek-tasks.due-soon` | `matchweek-tasks.due-soon` | HOUR | Matchweek tasks due within the next 24 hours. |
| `matchweek-tasks.overdue` | `matchweek-tasks.overdue` | DAY | Open matchweek tasks past their due date. |
| `fixtures.upcoming-fixture-reminder` | `fixtures.upcoming-fixture-reminder` | HOUR | Identify fixtures scheduled in the next 48 hours. |
| `fixtures.stale-fixture-review` | `fixtures.stale-fixture-review` | DAY | Flag fixtures whose scheduled time passed without a result. |
| `fixtures.postponed-fixture-review` | `fixtures.postponed-fixture-review` | DAY | Review fixtures postponed for more than 7 days. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished fixt_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending fixt_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `matchday-squads.pending-approval` | `matchday-squads.pending-approval` | HOUR | Squad selections awaiting approval for upcoming fixtures. |
| `matchday-squads.unsubmitted-selection` | `matchday-squads.unsubmitted-selection` | DAY | Fixtures within 48 hours with no squad selection at all. |

Jobs are defined with `defineFixtJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
