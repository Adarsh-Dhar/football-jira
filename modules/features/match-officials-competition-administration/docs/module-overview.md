# Module overview

**match officials competition administration** (`match-officials-competition-administration`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/match-officials-competition-administration`.

## Responsibilities

- CompetitionRegistrations domain (`competition-registrations` routes, backed by `comp_competition_registrations`)
- MatchOfficials domain (`match-officials` routes, backed by `comp_match_officials`)
- Correspondence domain (`correspondence` routes, backed by `comp_correspondence`)
- MatchDocuments domain (`match-documents` routes, backed by `comp_match_documents`)
- CompetitionRules domain (`competition-rules` routes, backed by `comp_competition_rules`)
- DisciplinaryNotices domain (`disciplinary-notices` routes, backed by `comp_disciplinary_notices`)
- AppealDeadlines domain (`appeal-deadlines` routes, backed by `comp_appeal_deadlines`)
- EligibilityChecks domain (`eligibility-checks` routes, backed by `comp_eligibility_checks`)
- Deadlines domain (`deadlines` routes, backed by `comp_deadlines`)
- AdminReports domain (`admin-reports` routes, backed by `comp_admin_reports`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `competition-registrations` | `competition-registrations` | 4 endpoints |
| `match-officials` | `match-officials` | 4 endpoints |
| `correspondence` | `correspondence` | 4 endpoints |
| `match-documents` | `match-documents` | 4 endpoints |
| `competition-rules` | `competition-rules` | 6 endpoints |
| `disciplinary-notices` | `disciplinary-notices` | 4 endpoints |
| `appeal-deadlines` | `appeal-deadlines` | 4 endpoints |
| `eligibility-checks` | `eligibility-checks` | 4 endpoints |
| `deadlines` | `deadlines` | 4 endpoints |
| `admin-reports` | `admin-reports` | 4 endpoints |

## Data

10 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `comp_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createCompJobSystem`.
