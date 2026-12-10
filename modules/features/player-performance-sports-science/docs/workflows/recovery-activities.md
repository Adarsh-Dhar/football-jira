# RecoveryActivities workflow — player performance sports science

Route base: `/recovery-activities` under `/modules/player-performance-sports-science`.

## Lifecycle

Status values (DB CHECK constraint):

`scheduled` → `done` → `skipped`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `PERF_RECOVERY_ACTIVITIES_INVALID_TRANSITION`.

## Actions

- `recovery-activities.create`
- `recovery-activities.update`

## Events

`perf.recovery_activities.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
