# Staff Management & Human Resources — Implementation Guide

> **Module:** `staff-management-human-resources` — mounted at `/modules/staff-management-human-resources`
> **Status:** scaffold (all endpoints return 501).
> **Reference implementation:** `academy-youth-development` — the only fully working module. Mirror its layering, conventions and file layout exactly.
> **Spec source:** `docs/README.md` maps every guide item to a route, table and access level. That table is the contract for this build.

## 1. Current state — what already exists

| Layer | Status | Files |
|---|---|---|
| Database migrations | Done — 15 migrations incl. audit logs + event outbox | `database/migrations/001_create_hr_staff.ts`, `database/migrations/002_create_hr_contracts.ts`, `database/migrations/003_create_hr_leave_requests.ts`, `database/migrations/004_create_hr_shifts.ts`, `database/migrations/005_create_hr_training_records.ts`, `database/migrations/006_create_hr_performance_reviews.ts`, `database/migrations/007_create_hr_feedback.ts`, `database/migrations/008_create_hr_grievances.ts`, `database/migrations/009_create_hr_disciplinary_cases.ts`, `database/migrations/010_create_hr_onboarding_tasks.ts`, `database/migrations/011_create_hr_offboarding_tasks.ts`, `database/migrations/012_create_hr_department_transfers.ts`, `database/migrations/013_create_hr_documents.ts`, `database/migrations/014_create_hr_audit_logs.ts`, `database/migrations/015_create_hr_event_outbox.ts` |
| Routes | Done — fully wired (auth, permission, validation, idempotency, audit) | `routes/contracts.routes.ts`, `routes/department-transfers.routes.ts`, `routes/disciplinary-cases.routes.ts`, `routes/documents.routes.ts`, `routes/feedback.routes.ts`, `routes/grievances.routes.ts`, `routes/leave-requests.routes.ts`, `routes/offboarding-tasks.routes.ts`, `routes/onboarding-tasks.routes.ts`, `routes/performance-reviews.routes.ts`, `routes/shifts.routes.ts`, `routes/staff.routes.ts`, `routes/training-records.routes.ts` |
| Schemas (zod) | Done — request/response contracts | 13 files |
| Controllers | **Stub** — 13/13 use `pending()` and return 501 | `controllers/contracts.controller.ts`, `controllers/department-transfers.controller.ts`, `controllers/disciplinary-cases.controller.ts`, `controllers/documents.controller.ts`, `controllers/feedback.controller.ts`, `controllers/grievances.controller.ts`, `controllers/leave-requests.controller.ts`, `controllers/offboarding-tasks.controller.ts`, `controllers/onboarding-tasks.controller.ts`, `controllers/performance-reviews.controller.ts`, `controllers/shifts.controller.ts`, `controllers/staff.controller.ts`, `controllers/training-records.controller.ts` |
| Middleware | Done — shared set (authenticate, authorize, require-club-context, validate-*, audit-*, idempotency, rate-limit) | 13 files |
| Permissions policy | Done — hr. (restricted resources use hr.restricted.). | `policies/permissions.ts` |
| Errors | Partial — only `app-error.ts`; no domain errors or catalogue | `errors/app-error.ts` |
| Events | Missing | — |
| Services | **Missing** | — |
| Repositories | **Missing** | — |
| Jobs | **Missing** | — |
| Integrations | **Missing** | — |
| Config | **Missing** | — |
| Types / utils | **Missing** | — |
| Seeds | **Missing** | — |
| Tests | **Missing** | — |
| Docs | Minimal — only `docs/README.md` | — |

## 2. Domain scope (from `docs/README.md`)

| Guide item | Route | Table | Access |
|---|---|---|---|
| Staff directory | `/staff` | `hr_staff` |  |
| Staff contracts | `/contracts` | `hr_contracts` | restricted |
| Leave management | `/leave-requests` | `hr_leave_requests` | + approval |
| Shift scheduling | `/shifts` | `hr_shifts` |  |
| Staff training; Professional development | `/training-records` | `hr_training_records` |  |
| Performance reviews | `/performance-reviews` | `hr_performance_reviews` | restricted |
| Staff feedback | `/feedback` | `hr_feedback` | restricted |
| Staff grievances | `/grievances` | `hr_grievances` | restricted |
| Disciplinary processes | `/disciplinary-cases` | `hr_disciplinary_cases` | restricted |
| Recruitment and onboarding | `/onboarding-tasks` | `hr_onboarding_tasks` |  |
| Offboarding | `/offboarding-tasks` | `hr_offboarding_tasks` |  |
| Department transfers | `/department-transfers` | `hr_department_transfers` | + approval |
| Employee documentation | `/documents` | `hr_documents` | restricted |

## 3. Work required — layer by layer

Do these in order. Each layer depends on the one above it.

### 3.1 Database seeds (`database/seeds/`)

Create lookup/reference seeds for every status, category and policy table this module owns, plus `index.ts` and `seed.types.ts`. Reference: `academy-youth-development/database/seeds/` (11 seed files).

Candidate seed files (adjust to the actual enum/check values in the migrations):

- `hr_staff` — review for enum/status/category columns that need seeded reference rows
- `hr_contracts` — review for enum/status/category columns that need seeded reference rows
- `hr_leave_requests` — review for enum/status/category columns that need seeded reference rows
- `hr_shifts` — review for enum/status/category columns that need seeded reference rows
- `hr_training_records` — review for enum/status/category columns that need seeded reference rows
- `hr_performance_reviews` — review for enum/status/category columns that need seeded reference rows
- `hr_feedback` — review for enum/status/category columns that need seeded reference rows
- `hr_grievances` — review for enum/status/category columns that need seeded reference rows
- `hr_disciplinary_cases` — review for enum/status/category columns that need seeded reference rows
- `hr_onboarding_tasks` — review for enum/status/category columns that need seeded reference rows
- `hr_offboarding_tasks` — review for enum/status/category columns that need seeded reference rows
- `hr_department_transfers` — review for enum/status/category columns that need seeded reference rows
- `hr_documents` — review for enum/status/category columns that need seeded reference rows

### 3.2 Repositories (`repositories/`)

Create one repository per domain table, plus `index.ts`. Reference: `academy-youth-development/repositories/` (20 files).

Each repository must provide at minimum: `findById`, `list` (with the filters/sorting the route schemas declare), `create`, `update`, and any domain queries the services need (e.g. lookups by club_id + status, expiry windows, aggregation for reports). Use the shared `SqlClient`/`configureDatabase` pool exactly as the academy repositories do.

- `hr_staff`
- `hr_contracts`
- `hr_leave_requests`
- `hr_shifts`
- `hr_training_records`
- `hr_performance_reviews`
- `hr_feedback`
- `hr_grievances`
- `hr_disciplinary_cases`
- `hr_onboarding_tasks`
- `hr_offboarding_tasks`
- `hr_department_transfers`
- `hr_documents`

### 3.3 Services and controllers — replace every `pending()` stub

Create `services/<domain>.service.ts` files (plus `index.ts`) and rewrite each controller to call them. Reference: `academy-youth-development/services/` and `academy-youth-development/controllers/`.

For every route resource below, implement the service methods behind the already-wired endpoints:

- **`contracts`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events
- **`department-transfers`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events
- **`disciplinary-cases`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events
- **`documents`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events
- **`feedback`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events
- **`grievances`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events
- **`leave-requests`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events
- **`offboarding-tasks`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events
- **`onboarding-tasks`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events
- **`performance-reviews`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events
- **`shifts`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events
- **`staff`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events
- **`training-records`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events

Service-layer rules that apply to every module (from the academy implementation):
- All queries scoped by `club_id`; never trust client-supplied club context.
- Domain invariants and state machines enforced in the service, not the controller.
- Throw domain errors (see 3.4) — never raw `Error` or HTTP codes from services.
- Write audit entries for mutations (middleware already records access; services record business-level audit where the academy does).
- Emit domain events for every state change other modules care about (see 3.5).

### 3.4 Domain errors (`errors/`)

Expand beyond `app-error.ts` to match the reference: one error file per domain aggregate, plus `error-codes.ts`, `error-catalogue.ts` and `error-factory.ts`, and an `index.ts` barrel. Error codes are a stable API contract — document them in `docs/api/error-responses.md`.

### 3.5 Events (`events/`)

Target the reference layout: `<domain>.events.ts` per aggregate, `event-names.ts`, `event-bus.ts`, `event-dispatcher.ts`, `event-outbox.ts`, `event-registry.ts`, `outbox-runtime.ts`, `foreign-outbox.ts`, and `handlers/*.handler.ts` for cross-module reactions. The `hr_event_outbox` table already exists — wire the transactional outbox pattern from the academy (`events/event-outbox.ts`, `outbox-runtime.ts`).


### 3.6 Jobs (`jobs/`)

Create the job subsystem mirroring `academy-youth-development/jobs/`: `job.types.ts`, `job-registry.ts`, `job-scheduler.ts`, `job-runner.ts`, `job-task-dispatcher.ts`, `job-task-handlers.ts`, a module job-handlers file, per-domain folders, and `index.ts` exporting `create<Module>JobSystem` and the handlers map (the academy index.ts shows the export shape the main server expects).

Typical jobs for this kind of module — pick the ones the spec implies:
- Scheduled expiry/ deadline scans (e.g. approaching contract expiry, appeal deadlines, certification renewals) emitting reminder events.
- Recurring report generation for the `/reports` endpoints.
- Integration sync jobs (outbound webhooks, calendar/document sync) with retry per the academy retry policy.
- Maintenance/cleanup jobs for transient state.

### 3.7 Integrations (`integrations/`)

Create provider ports + clients + `factory.ts` + `health.ts` mirroring `academy-youth-development/integrations/`. Reuse shared helpers (http-client, provider-port, env, webhook-security) from the academy integrations/common folder or lift them into `modules/shared` if multiple modules need them.

Candidate integrations for this module (only build what the spec calls for):
- communications/email, communications/messaging, communications/push — notifications
- calendar — scheduling/appointments
- documents/storage, documents/esignature — agreements, waivers, reports
- finance — expense/payment status sync (never payroll)
- medical / performance / football / staff-verification / travel / atlassian — only where the domain spec requires external data

### 3.8 Config, types, utils

- `config/`: env.ts + app/database/auth/security/rate-limit/logging/feature-flags/notifications/integrations/storage configs + index.ts (copy the academy set and trim to what this module uses).
- `types/`: shared domain types used across services/repositories.
- `utils/`: domain helpers (e.g. date windows, money formatting, status transitions) plus the shared async/date/format/data/files/security/report utilities the services need — copy the relevant ones from the academy utils tree rather than inventing new helpers.

### 3.9 Tests (`tests/`)

Mirror `academy-youth-development/tests/`: `unit/` (one service test per service, plus `route-security.test.ts` proving every route enforces auth + permission), `integration/` (cross-module and DB-backed workflow tests), `fixtures/` and the `fake-sql-client.ts` helper. Every endpoint must have at least: auth rejection, permission rejection, validation failure and happy-path coverage.

### 3.10 Documentation (`docs/`)

Expand `docs/README.md` into the full academy doc tree: `module-overview.md`, `architecture.md`, `api/` (openapi.yaml, authentication, response-format, pagination, error-responses, webhooks), `database/` (schema, entity-relationships, migrations, data-dictionary), `security/` (authentication, authorization, permissions-matrix, data-protection, audit-logging + any restricted-access doc this domain needs, e.g. safeguarding-access equivalent), `workflows/` (one doc per business process in section 2 of this guide), `integrations/`, `jobs/`, `events/`, `operations/`, `testing/`, `decisions/`.

### 3.11 Module entry point and main-server wiring

Update `index.ts` to export the job system, event bus pieces, utils and service configuration exactly like `academy-youth-development/index.ts` does (`create<Module>JobSystem`, `<module>JobHandlers`, `export * from "./events/index.ts"`, `export * from "./utils/index.ts"`, service configurators). Then wire the module into `modules/index.ts` the same way the academy is wired: import the router, call its `configure*Access()`/job-system setup inside the `database` block, and mount scheduled jobs if the module has them.

## 4. Cross-module participation

- Publish staff join/leave events consumed by club-structure-hierarchy-governance (org chart), department-management (assignments) and every module's permission scoping.

## 5. Suggested build order

1. Seeds + repositories for every table in section 2.
2. Services + real controllers, domain by domain, simplest resource first.
3. Domain errors + event definitions; wire the outbox.
4. Cross-module event consumers/producers.
5. Jobs, then integrations.
6. Config/types/utils cleanup and `index.ts` exports.
7. Tests (unit → integration → route-security).
8. Full docs tree.

## 6. Definition of done

- [ ] Zero `pending()` imports remain in `controllers/`; every route returns real data.
- [ ] Every table in `docs/README.md` has a repository and is exercised through its routes.
- [ ] All mutations are idempotent, audited and emit outbox events.
- [ ] Restricted resources enforce `*.restricted.*` permissions and any approval workflow the spec requires.
- [ ] Unit + integration + route-security tests pass.
- [ ] Module compiles standalone and is wired into `modules/index.ts` like the academy.
- [ ] `docs/` matches the academy documentation structure.
