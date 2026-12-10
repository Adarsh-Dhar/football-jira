# Module overview

**season planning long term strategy** (`season-planning-long-term-strategy`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/season-planning-long-term-strategy`.

## Responsibilities

- Seasons domain (`seasons` routes, backed by `season_seasons`)
- Objectives domain (`objectives` routes, backed by `season_objectives`)
- SquadPlans domain (`squad-plans` routes, backed by `season_squad_plans`)
- CalendarEntries domain (`calendar-entries` routes, backed by `season_calendar_entries`)
- BudgetPlans domain (`budget-plans` routes, backed by `season_budget_plans`)
- Reviews domain (`reviews` routes, backed by `season_reviews`)
- Initiatives domain (`initiatives` routes, backed by `season_initiatives`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `seasons` | `seasons` | 4 endpoints |
| `objectives` | `objectives` | 5 endpoints |
| `squad-plans` | `squad-plans` | 5 endpoints |
| `calendar-entries` | `calendar-entries` | 4 endpoints |
| `budget-plans` | `budget-plans` | 5 endpoints |
| `reviews` | `reviews` | 5 endpoints |
| `initiatives` | `initiatives` | 4 endpoints |

## Data

7 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `season_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createSeasonJobSystem`.
