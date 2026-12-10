# Module overview

**squad player coordination** (`squad-player-coordination`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/squad-player-coordination`.

## Responsibilities

- Players domain (`players` routes, backed by `squad_players`)
- Squads domain (`squads` routes, backed by `squad_squads`)
- Memberships domain (`memberships` routes, backed by `squad_memberships`)
- Availability domain (`availability` routes, backed by `squad_availability`)
- Selections domain (`selections` routes, backed by `squad_selections`)
- OnboardingTasks domain (`onboarding-tasks` routes, backed by `squad_onboarding_tasks`)
- Calendars domain (`calendars` routes, backed by `squad_calendars`)
- EmergencyContacts domain (`emergency-contacts` routes, backed by `squad_emergency_contacts`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `players` | `players` | 4 endpoints |
| `squads` | `squads` | 4 endpoints |
| `memberships` | `memberships` | 4 endpoints |
| `availability` | `availability` | 4 endpoints |
| `selections` | `selections` | 6 endpoints |
| `onboarding-tasks` | `onboarding-tasks` | 4 endpoints |
| `calendars` | `calendars` | 4 endpoints |
| `emergency-contacts` | `emergency-contacts` | 4 endpoints |

## Data

9 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `squad_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createSquadJobSystem`.
