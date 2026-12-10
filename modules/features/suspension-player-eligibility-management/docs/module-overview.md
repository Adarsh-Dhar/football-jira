# Module overview

**suspension player eligibility management** (`suspension-player-eligibility-management`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/suspension-player-eligibility-management`.

## Responsibilities

- CardEvents domain (`card-events` routes, backed by `elig_card_events`)
- ThresholdRules domain (`threshold-rules` routes, backed by `elig_threshold_rules`)
- Suspensions domain (`suspensions` routes, backed by `elig_suspensions`)
- SuspensionMatches domain (`suspension-matches` routes, backed by `elig_suspension_matches`)
- Appeals domain (`appeals` routes, backed by `elig_appeals`)
- EligibilityChecks domain (`eligibility-checks` routes, backed by `elig_eligibility_checks`)
- InternalRestrictions domain (`internal-restrictions` routes, backed by `elig_internal_restrictions`)
- SquadAlerts domain (`squad-alerts` routes, backed by `elig_squad_alerts`)
- Reports domain (`reports` routes, backed by `elig_reports`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `card-events` | `card-events` | 4 endpoints |
| `threshold-rules` | `threshold-rules` | 6 endpoints |
| `suspensions` | `suspensions` | 4 endpoints |
| `suspension-matches` | `suspension-matches` | 4 endpoints |
| `appeals` | `appeals` | 4 endpoints |
| `eligibility-checks` | `eligibility-checks` | 4 endpoints |
| `internal-restrictions` | `internal-restrictions` | 6 endpoints |
| `squad-alerts` | `squad-alerts` | 4 endpoints |
| `reports` | `reports` | 4 endpoints |

## Data

9 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `elig_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createEligJobSystem`.
