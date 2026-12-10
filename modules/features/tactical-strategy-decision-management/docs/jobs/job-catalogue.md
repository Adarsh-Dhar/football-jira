# Job catalogue — tactical strategy decision management

17 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `formations.retired-formation-review` | `formations.retired-formation-review` | DAY | Retired formations still referenced by recent game plans. |
| `lineups.unconfirmed-lineup-review` | `lineups.unconfirmed-lineup-review` | HOUR | Draft lineups on game plans for fixtures within 48 hours. |
| `lineups.missing-lineup-review` | `lineups.missing-lineup-review` | DAY | Upcoming fixtures with approved game plans but no lineup at all. |
| `opposition-analyses.missing-analysis` | `opposition-analyses.missing-analysis` | DAY | Fixtures within 7 days with no opposition analysis. |
| `opposition-analyses.stale-analysis-review` | `opposition-analyses.stale-analysis-review` | HOUR | Opposition analyses older than 30 days for upcoming fixtures. |
| `game-plans.upcoming-fixture-plan-review` | `game-plans.upcoming-fixture-plan-review` | DAY | Game plans for fixtures starting within the next 7 days. |
| `game-plans.stale-draft-review` | `game-plans.stale-draft-review` | DAY | Draft game plans untouched for more than 14 days. |
| `game-plans.unapproved-plan-review` | `game-plans.unapproved-plan-review` | HOUR | Fixtures within 48 hours whose game plans are still draft. |
| `decisions.pending-decision-review` | `decisions.pending-decision-review` | DAY | Proposed decisions awaiting a decision for more than 14 days. |
| `set-pieces.library-review` | `set-pieces.library-review` | WEEK | Weekly review of set-piece library freshness per club. |
| `video-sessions.upcoming-session-reminder` | `video-sessions.upcoming-session-reminder` | HOUR | Planned video sessions scheduled within the next 48 hours. |
| `video-sessions.stale-planned-review` | `video-sessions.stale-planned-review` | DAY | Planned sessions whose scheduled time passed over 7 days ago. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished tact_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending tact_event_outbox events through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `decision-options.optionless-decision-review` | `decision-options.optionless-decision-review` | DAY | Proposed decisions with no options recorded for review. |
| `player-roles.uncovered-plan-review` | `player-roles.uncovered-plan-review` | DAY | Approved game plans without any assigned player roles. |

Jobs are defined with `defineTactJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
