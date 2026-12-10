# Module overview

**player welfare personal support** (`player-welfare-personal-support`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/player-welfare-personal-support`.

## Responsibilities

- Profiles domain (`profiles` routes, backed by `welf_profiles`)
- CheckIns domain (`check-ins` routes, backed by `welf_check_ins`)
- SupportRequests domain (`support-requests` routes, backed by `welf_support_requests`)
- CounsellingAppointments domain (`counselling-appointments` routes, backed by `welf_counselling_appointments`)
- WorkloadConcerns domain (`workload-concerns` routes, backed by `welf_workload_concerns`)
- FamilySupport domain (`family-support` routes, backed by `welf_family_support`)
- RelocationAssistance domain (`relocation-assistance` routes, backed by `welf_relocation_assistance`)
- LanguageSupport domain (`language-support` routes, backed by `welf_language_support`)
- FinancialEducation domain (`financial-education` routes, backed by `welf_financial_education`)
- CareerDevelopment domain (`career-development` routes, backed by `welf_career_development`)
- RetirementTransition domain (`retirement-transition` routes, backed by `welf_retirement_transition`)
- Grievances domain (`grievances` routes, backed by `welf_grievances`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `profiles` | `profiles` | 4 endpoints |
| `check-ins` | `check-ins` | 4 endpoints |
| `support-requests` | `support-requests` | 4 endpoints |
| `counselling-appointments` | `counselling-appointments` | 4 endpoints |
| `workload-concerns` | `workload-concerns` | 4 endpoints |
| `family-support` | `family-support` | 4 endpoints |
| `relocation-assistance` | `relocation-assistance` | 4 endpoints |
| `language-support` | `language-support` | 4 endpoints |
| `financial-education` | `financial-education` | 4 endpoints |
| `career-development` | `career-development` | 4 endpoints |
| `retirement-transition` | `retirement-transition` | 4 endpoints |
| `grievances` | `grievances` | 4 endpoints |

## Data

12 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `welf_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createWelfJobSystem`.
