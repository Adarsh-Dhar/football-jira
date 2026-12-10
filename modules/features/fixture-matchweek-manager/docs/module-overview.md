# Module overview

**fixture matchweek manager** (`fixture-matchweek-manager`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/fixture-matchweek-manager`.

## Responsibilities

- Competitions domain (`competitions` routes, backed by `fixt_competitions`)
- Fixtures domain (`fixtures` routes, backed by `fixt_fixtures`)
- Matchweeks domain (`matchweeks` routes, backed by `fixt_matchweeks`)
- MatchweekTasks domain (`matchweek-tasks` routes, backed by `fixt_matchweek_tasks`)
- KickoffChanges domain (`kickoff-changes` routes, backed by `fixt_kickoff_changes`)
- MatchdaySquads domain (`matchday-squads` routes, backed by `fixt_matchday_squads`)
- MatchReports domain (`match-reports` routes, backed by `fixt_match_reports`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `competitions` | `competitions` | 4 endpoints |
| `fixtures` | `fixtures` | 4 endpoints |
| `matchweeks` | `matchweeks` | 4 endpoints |
| `matchweek-tasks` | `matchweek-tasks` | 4 endpoints |
| `kickoff-changes` | `kickoff-changes` | 4 endpoints |
| `matchday-squads` | `matchday-squads` | 6 endpoints |
| `match-reports` | `match-reports` | 4 endpoints |

## Data

8 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `fixt_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createFixtJobSystem`.
