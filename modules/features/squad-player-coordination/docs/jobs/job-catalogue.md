# Job catalogue — squad player coordination

18 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `calendars.upcoming-week` | `calendars.upcoming-week` | DAY | Personal schedule entries starting within the next 7 days. |
| `calendars.inactive-player` | `calendars.inactive-player` | DAY | Calendar entries belonging to inactive or departed players. |
| `selections.pending-approval` | `selections.pending-approval` | HOUR | Proposed selections awaiting approval for more than 24 hours. |
| `selections.stale-proposed` | `selections.stale-proposed` | DAY | Proposed selections older than 7 days should be confirmed or rejected. |
| `players.inactive-review` | `players.inactive-review` | DAY | Flag players inactive for more than 90 days for status review. |
| `players.departed-number-review` | `players.departed-number-review` | DAY | Departed players still holding a squad number need cleanup. |
| `squads.season-rollover-review` | `squads.season-rollover-review` | DAY | Season/roster counts per squad for rollover planning. |
| `squads.archived-cleanup` | `squads.archived-cleanup` | DAY | Archived squads with lingering active memberships need review. |
| `emergency-contacts.missing` | `emergency-contacts.missing` | DAY | Active players without any emergency contact on file. |
| `memberships.empty-squads` | `memberships.empty-squads` | DAY | Active squads with zero active members need attention. |
| `memberships.multi-squad-review` | `memberships.multi-squad-review` | HOUR | Players holding active memberships in multiple squads. |
| `availability.long-term-unavailable` | `availability.long-term-unavailable` | DAY | Players unavailable for more than 60 days need medical/selection review. |
| `availability.stale-current` | `availability.stale-current` | DAY | Current availability records older than 180 days may be stale. |
| `maintenance.outbox-backlog` | `maintenance.outbox-backlog` | MINUTE | Report unpublished squad_event_outbox backlog size. |
| `maintenance.outbox-dispatch` | `maintenance.outbox-dispatch` | MINUTE | Drain pending squad_event_outbox events and foreign outboxes through the relay. |
| `maintenance.audit-log-review` | `maintenance.audit-log-review` | DAY | Weekly count of audit log volume for capacity review. |
| `onboarding-tasks.open-aging` | `onboarding-tasks.open-aging` | DAY | Open onboarding tasks older than 14 days need follow-up. |
| `onboarding-tasks.blocked-review` | `onboarding-tasks.blocked-review` | DAY | Blocked onboarding tasks need unblocking or escalation. |

Jobs are defined with `defineSquadJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
