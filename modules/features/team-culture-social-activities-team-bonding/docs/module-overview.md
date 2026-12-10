# Module overview

**team culture social activities team bonding** (`team-culture-social-activities-team-bonding`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/team-culture-social-activities-team-bonding`.

## Responsibilities

- Events domain (`events` routes, backed by `culture_events`)
- DinnerPlans domain (`dinner-plans` routes, backed by `culture_dinner_plans`)
- Rsvps domain (`rsvps` routes, backed by `culture_rsvps`)
- DietaryRequirements domain (`dietary-requirements` routes, backed by `culture_dietary_requirements`)
- Transport domain (`transport` routes, backed by `culture_transport`)
- Expenses domain (`expenses` routes, backed by `culture_expenses`)
- Birthdays domain (`birthdays` routes, backed by `culture_birthdays`)
- Celebrations domain (`celebrations` routes, backed by `culture_celebrations`)
- Feedback domain (`feedback` routes, backed by `culture_feedback`)
- Traditions domain (`traditions` routes, backed by `culture_traditions`)
- Recognitions domain (`recognitions` routes, backed by `culture_recognitions`)
- SocialBudgets domain (`social-budgets` routes, backed by `culture_social_budgets`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `events` | `events` | 4 endpoints |
| `dinner-plans` | `dinner-plans` | 4 endpoints |
| `rsvps` | `rsvps` | 4 endpoints |
| `dietary-requirements` | `dietary-requirements` | 4 endpoints |
| `transport` | `transport` | 4 endpoints |
| `expenses` | `expenses` | 4 endpoints |
| `birthdays` | `birthdays` | 4 endpoints |
| `celebrations` | `celebrations` | 4 endpoints |
| `feedback` | `feedback` | 4 endpoints |
| `traditions` | `traditions` | 4 endpoints |
| `recognitions` | `recognitions` | 4 endpoints |
| `social-budgets` | `social-budgets` | 4 endpoints |

## Data

12 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `culture_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createCultureJobSystem`.
