# Module overview

**tactical strategy decision management** (`tactical-strategy-decision-management`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/tactical-strategy-decision-management`.

## Responsibilities

- GamePlans domain (`game-plans` routes, backed by `tact_game_plans`)
- Formations domain (`formations` routes, backed by `tact_formations`)
- SetPieces domain (`set-pieces` routes, backed by `tact_set_pieces`)
- OppositionAnalyses domain (`opposition-analyses` routes, backed by `tact_opposition_analyses`)
- PlayerRoles domain (`player-roles` routes, backed by `tact_player_roles`)
- Lineups domain (`lineups` routes, backed by `tact_lineups`)
- VideoSessions domain (`video-sessions` routes, backed by `tact_video_sessions`)
- Decisions domain (`decisions` routes, backed by `tact_decisions`)
- DecisionOptions domain (`decision-options` routes, backed by `tact_decision_options`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `game-plans` | `game-plans` | 6 endpoints |
| `formations` | `formations` | 4 endpoints |
| `set-pieces` | `set-pieces` | 4 endpoints |
| `opposition-analyses` | `opposition-analyses` | 4 endpoints |
| `player-roles` | `player-roles` | 4 endpoints |
| `lineups` | `lineups` | 6 endpoints |
| `video-sessions` | `video-sessions` | 4 endpoints |
| `decisions` | `decisions` | 6 endpoints |
| `decision-options` | `decision-options` | 4 endpoints |

## Data

10 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `tact_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createTactJobSystem`.
