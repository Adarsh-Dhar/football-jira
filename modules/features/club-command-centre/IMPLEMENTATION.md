# Club Command Centre — Implementation Guide

> **Module:** `club-command-centre` — mounted at `/modules/club-command-centre`
> **Status:** implemented (services, repositories, events, jobs, seeds, unit tests).
> **Reference implementation:** `academy-youth-development` — mirrored for layering, conventions and file layout.
> **Spec source:** `docs/README.md` maps every guide item to a route, table and access level.

## 1. Current state — what exists

| Layer | Status | Files |
|---|---|---|
| Database migrations | Done — 9 migrations (briefings, calendar events, notifications, KPIs, widgets, reports, audit logs, event outbox, reference data) | `database/migrations/` |
| Routes | Done — fully wired (auth, permission, validation, idempotency, audit) | `routes/` |
| Schemas (zod) | Done — request/response contracts | `schemas/` |
| Controllers | Done — real handlers calling services | `controllers/` |
| Middleware | Done — shared set; permission guard tagged `isClubCommandCentrePermissionGuard` | `middleware/` |
| Permissions policy | Done | `policies/permissions.ts` |
| Errors | Done — full tree (codes, catalogue, factory, per-aggregate errors, barrel) | `errors/` |
| Events | Done — outbox pattern, per-aggregate event factories (`cmd.*` names), handlers, runtime | `events/` |
| Services | Done — 6 aggregates + `configureClubCommandCentreAccess` | `services/` |
| Repositories | Done — 6 domain repos + audit + event-outbox + reference-data | `repositories/` |
| Jobs | Done — job runner/scheduler/dispatcher stack + `createClubCommandCentreJobSystem` + `commandCentreJobHandlers` | `jobs/` |
| Config / types | Done — trimmed config set, shared types (`PageQuery`/`PageResult`/`pageMeta`) | `config/`, `types/` |
| Seeds | Done — status/severity/type/category reference seeds into `cmd_reference_data` | `database/seeds/` |
| Tests | Done — unit service tests + `route-security.test.ts` (11 tests, all passing) | `tests/unit/` |
| Module entry point | Done — exports job system, events, services, `configureClubCommandCentreAccess`; default router preserved | `index.ts` |

## 2. Domain scope (from `docs/README.md`)

| Guide item | Route | Table |
|---|---|---|
| Manager's briefings | `/briefings` | `cmd_briefings` |
| Calendar & notifications | `/calendar-events`, `/notifications` | `cmd_calendar_events`, `cmd_notifications` |
| Reports & analytics / KPIs / widgets | `/kpis`, `/widgets`, `/reports` | `cmd_kpis`, `cmd_widgets`, `cmd_reports` |

## 3. Remaining work

### 3.1 Integrations (`integrations/`)

Skipped deliberately: the spec implies no external providers. If notification delivery (email/push) or document export is required later, mirror `academy-youth-development/integrations/` (ports + clients + `factory.ts` + `health.ts`).

### 3.2 Cross-module event consumption

This module emits `cmd.*` events via the outbox but consumes no upstream events yet. When other modules publish briefing/report triggers, add a `foreign-outbox` consumer mirroring `squad-player-coordination/events/academy-promotion.consumer.ts`.

### 3.3 Main-server wiring (`modules/index.ts`)

`index.ts` exports `createClubCommandCentreJobSystem`, `commandCentreJobHandlers`, events and `configureClubCommandCentreAccess`, but `modules/index.ts` (platform-owned) does not yet call `configureClubCommandCentreAccess()` inside the `database` block or start the job system — same gap as every non-academy module; handled once centrally.

### 3.4 Documentation (`docs/`)

Only `docs/README.md` exists. Expand toward the academy doc tree when prioritised: `api/` (openapi.yaml, error-responses for the `CMD_*` codes), `database/`, `security/permissions-matrix.md`, `workflows/` (briefing lifecycle, report generation), `jobs/`, `events/`, `operations/`, `testing/`, `decisions/`.

### 3.5 Integration tests (`tests/integration/`)

Unit + route-security coverage exists. DB-backed integration tests (migrations + seeds + report generation flows) remain, mirroring `academy-youth-development/tests/integration/` (`npm run test:db`).

## 4. Domain rules enforced in services

- All queries scoped by `club_id`; client-supplied club context is never trusted.
- Briefings: `draft -> published|archived`, `published -> archived`, archived is terminal and immutable.
- Calendar events: `scheduled -> completed|cancelled`; completed/cancelled are terminal; `ends_at` must be after `starts_at`.
- Notifications: `unread -> read|dismissed`, `read -> dismissed`, dismissed is terminal.
- KPIs: `active -> archived` (terminal); target/current values must be numeric.
- Widgets: `active`/`disabled` toggle freely; `config` shape validated.
- Reports: `requested -> generated|failed`; only `GENERATABLE_REPORT_TYPES` can be generated; `failed -> requested` retry is allowed, `generated` reports are immutable; generation writes `result`/`generated_at`/`error` and emits `cmd.report.generated|failed`.
- Every mutation writes `cmd_audit_logs` via middleware/audit repository and appends a `cmd.*` event to `cmd_event_outbox` inside the same transaction.
