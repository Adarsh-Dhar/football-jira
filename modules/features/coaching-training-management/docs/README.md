# coaching-training-management

Status: scaffold (all endpoints return 501).
Guide source: Navigation 02 - Football (Coaching & Training).
Permission prefix: `coach.` (restricted resources use `coach.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Training sessions; Training cancelled | `/sessions` | `coach_sessions` |  |
| Session preparation | `/session-plans` | `coach_session_plans` |  + approval |
| Drill library | `/drills` | `coach_drills` |  |
| Training attendance | `/attendance` | `coach_attendance` |  |
| Training groups | `/training-groups` | `coach_training_groups` |  |
| Coaching assignments | `/coach-assignments` | `coach_coach_assignments` |  |
| Individual development | `/development-objectives` | `coach_development_objectives` |  |
| Training programme planning | `/training-programmes` | `coach_training_programmes` |  |

Also generated: `coach_audit_logs`, `coach_event_outbox`.

Not built: services, repositories, jobs, events, integrations, tests.
