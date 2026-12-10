# Player Welfare & Personal Support — Implementation Guide

> **Module:** `player-welfare-personal-support` — mounted at `/modules/player-welfare-personal-support`
> **Status:** scaffold (all endpoints return 501).
> **Reference implementation:** `academy-youth-development` — the only fully working module. Mirror its layering, conventions and file layout exactly.
> **Spec source:** `docs/README.md` maps every guide item to a route, table and access level. That table is the contract for this build.

## 1. Current state — what already exists

| Layer | Status | Files |
|---|---|---|
| Database migrations | Done — 14 migrations incl. audit logs + event outbox | `database/migrations/001_create_welf_profiles.ts`, `database/migrations/002_create_welf_check_ins.ts`, `database/migrations/003_create_welf_support_requests.ts`, `database/migrations/004_create_welf_counselling_appointments.ts`, `database/migrations/005_create_welf_workload_concerns.ts`, `database/migrations/006_create_welf_family_support.ts`, `database/migrations/007_create_welf_relocation_assistance.ts`, `database/migrations/008_create_welf_language_support.ts`, `database/migrations/009_create_welf_financial_education.ts`, `database/migrations/010_create_welf_career_development.ts`, `database/migrations/011_create_welf_retirement_transition.ts`, `database/migrations/012_create_welf_grievances.ts`, `database/migrations/013_create_welf_audit_logs.ts`, `database/migrations/014_create_welf_event_outbox.ts` |
| Routes | Done — fully wired (auth, permission, validation, idempotency, audit) | `routes/career-development.routes.ts`, `routes/check-ins.routes.ts`, `routes/counselling-appointments.routes.ts`, `routes/family-support.routes.ts`, `routes/financial-education.routes.ts`, `routes/grievances.routes.ts`, `routes/language-support.routes.ts`, `routes/profiles.routes.ts`, `routes/relocation-assistance.routes.ts`, `routes/retirement-transition.routes.ts`, `routes/support-requests.routes.ts`, `routes/workload-concerns.routes.ts` |
| Schemas (zod) | Done — request/response contracts | 12 files |
| Controllers | **Stub** — 12/12 use `pending()` and return 501 | `controllers/career-development.controller.ts`, `controllers/check-ins.controller.ts`, `controllers/counselling-appointments.controller.ts`, `controllers/family-support.controller.ts`, `controllers/financial-education.controller.ts`, `controllers/grievances.controller.ts`, `controllers/language-support.controller.ts`, `controllers/profiles.controller.ts`, `controllers/relocation-assistance.controller.ts`, `controllers/retirement-transition.controller.ts`, `controllers/support-requests.controller.ts`, `controllers/workload-concerns.controller.ts` |
| Middleware | Done — shared set (authenticate, authorize, require-club-context, validate-*, audit-*, idempotency, rate-limit) | 13 files |
| Permissions policy | Done — welf. (restricted resources use welf.restricted.). | `policies/permissions.ts` |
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
| Player welfare profiles (authorised support information) | `/profiles` | `welf_profiles` | restricted |
| Regular welfare check-ins | `/check-ins` | `welf_check_ins` | restricted |
| Confidential support requests | `/support-requests` | `welf_support_requests` | restricted |
| Counselling appointment coordination (booking only) | `/counselling-appointments` | `welf_counselling_appointments` | restricted |
| Flag concerns for authorised professionals | `/workload-concerns` | `welf_workload_concerns` | restricted |
| Family-related assistance | `/family-support` | `welf_family_support` | restricted |
| Relocation for new players | `/relocation-assistance` | `welf_relocation_assistance` |  |
| Language assistance | `/language-support` | `welf_language_support` |  |
| Financial education sessions | `/financial-education` | `welf_financial_education` |  |
| Career and personal development planning | `/career-development` | `welf_career_development` |  |
| Retirement transition support | `/retirement-transition` | `welf_retirement_transition` | restricted |
| Confidential player complaints | `/grievances` | `welf_grievances` | restricted |

### Domain rules called out in the spec

- Sensitive welfare and counselling records live in restricted specialist systems; this module coordinates access and scheduling only.

## 3. Work required — layer by layer

Do these in order. Each layer depends on the one above it.

### 3.1 Database seeds (`database/seeds/`)

Create lookup/reference seeds for every status, category and policy table this module owns, plus `index.ts` and `seed.types.ts`. Reference: `academy-youth-development/database/seeds/` (11 seed files).

Candidate seed files (adjust to the actual enum/check values in the migrations):

- `welf_profiles` — review for enum/status/category columns that need seeded reference rows
- `welf_check_ins` — review for enum/status/category columns that need seeded reference rows
- `welf_support_requests` — review for enum/status/category columns that need seeded reference rows
- `welf_counselling_appointments` — review for enum/status/category columns that need seeded reference rows
- `welf_workload_concerns` — review for enum/status/category columns that need seeded reference rows
- `welf_family_support` — review for enum/status/category columns that need seeded reference rows
- `welf_relocation_assistance` — review for enum/status/category columns that need seeded reference rows
- `welf_language_support` — review for enum/status/category columns that need seeded reference rows
- `welf_financial_education` — review for enum/status/category columns that need seeded reference rows
- `welf_career_development` — review for enum/status/category columns that need seeded reference rows
- `welf_retirement_transition` — review for enum/status/category columns that need seeded reference rows
- `welf_grievances` — review for enum/status/category columns that need seeded reference rows

### 3.2 Repositories (`repositories/`)

Create one repository per domain table, plus `index.ts`. Reference: `academy-youth-development/repositories/` (20 files).

Each repository must provide at minimum: `findById`, `list` (with the filters/sorting the route schemas declare), `create`, `update`, and any domain queries the services need (e.g. lookups by club_id + status, expiry windows, aggregation for reports). Use the shared `SqlClient`/`configureDatabase` pool exactly as the academy repositories do.

- `welf_profiles`
- `welf_check_ins`
- `welf_support_requests`
- `welf_counselling_appointments`
- `welf_workload_concerns`
- `welf_family_support`
- `welf_relocation_assistance`
- `welf_language_support`
- `welf_financial_education`
- `welf_career_development`
- `welf_retirement_transition`
- `welf_grievances`

### 3.3 Services and controllers — replace every `pending()` stub

Create `services/<domain>.service.ts` files (plus `index.ts`) and rewrite each controller to call them. Reference: `academy-youth-development/services/` and `academy-youth-development/controllers/`.

For every route resource below, implement the service methods behind the already-wired endpoints:

- **`career-development`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events
- **`check-ins`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events
- **`counselling-appointments`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events
- **`family-support`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events
- **`financial-education`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events
- **`grievances`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events
- **`language-support`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events
- **`profiles`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events
- **`relocation-assistance`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events
- **`retirement-transition`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events
- **`support-requests`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events
- **`workload-concerns`** — list / detail reads with pagination, filtering and permission-scoped queries; create with validation, idempotency, audit mutation and domain event publication; update with optimistic checks, audit mutation and change events

Service-layer rules that apply to every module (from the academy implementation):
- All queries scoped by `club_id`; never trust client-supplied club context.
- Domain invariants and state machines enforced in the service, not the controller.
- Throw domain errors (see 3.4) — never raw `Error` or HTTP codes from services.
- Write audit entries for mutations (middleware already records access; services record business-level audit where the academy does).
- Emit domain events for every state change other modules care about (see 3.5).

### 3.4 Domain errors (`errors/`)

Expand beyond `app-error.ts` to match the reference: one error file per domain aggregate, plus `error-codes.ts`, `error-catalogue.ts` and `error-factory.ts`, and an `index.ts` barrel. Error codes are a stable API contract — document them in `docs/api/error-responses.md`.

### 3.5 Events (`events/`)

Target the reference layout: `<domain>.events.ts` per aggregate, `event-names.ts`, `event-bus.ts`, `event-dispatcher.ts`, `event-outbox.ts`, `event-registry.ts`, `outbox-runtime.ts`, `foreign-outbox.ts`, and `handlers/*.handler.ts` for cross-module reactions. The `welf_event_outbox` table already exists — wire the transactional outbox pattern from the academy (`events/event-outbox.ts`, `outbox-runtime.ts`).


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

- Restricted case access only; publish workload/fatigue concerns to player-performance-sports-science and medical-performance-coordination via authorised channels.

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
