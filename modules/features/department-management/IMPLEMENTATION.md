# Navigation 05 - People & Culture (Departments & Staff) — Implementation Guide

> **Module:** `department-management` — mounted at `/modules/department-management`
> **Status:** implemented (services, repositories, events, jobs, seeds, unit tests).
> **Reference implementation:** `academy-youth-development` — mirrored for layering, conventions and file layout.
> **Spec source:** `docs/README.md` maps every guide item to a route, table and access level.

## 1. Current state — what exists

| Layer | Status | Files |
|---|---|---|
| Database migrations | Done — 8 migrations (incl. `dept_reference_data` + outbox relay columns) | `database/migrations/` |
| Routes | Done — fully wired (auth, permission, validation, idempotency, audit) | `routes/` |
| Schemas (zod) | Done — request/response contracts incl. `status` on update schemas | `schemas/` |
| Controllers | Done — real handlers calling services | `controllers/` |
| Middleware | Done — shared set; permission guard tagged `isDepartmentPermissionGuard` | `middleware/` |
| Permissions policy | Done — `dept.` prefix | `policies/permissions.ts` |
| Errors | Done — full tree (codes, catalogue, factory, per-aggregate errors, barrel) | `errors/` |
| Events | Done — outbox pattern, per-aggregate event factories, audit handler, runtime | `events/` |
| Services | Done — 5 aggregates + `configureDepartmentManagementAccess` | `services/` |
| Repositories | Done — 5 domain repos + audit + event-outbox | `repositories/` |
| Jobs | Done — 18 jobs across 7 categories + `createDepartmentManagementJobSystem` | `jobs/` |
| Config / types / utils | Done — trimmed config set, shared types, pagination/string/date utils | `config/`, `types/`, `utils/` |
| Seeds | Done — status + role-title reference seeds into `dept_reference_data` | `database/seeds/` |
| Tests | Done — unit service tests + route-security coverage | `tests/unit/` |
| Docs | Minimal — only `docs/README.md` | — |

## 2. Domain scope (from `docs/README.md`)

| Guide item | Route | Table | Access |
|---|---|---|---|
| Departments | `/departments` | `dept_departments` | `dept.departments.*` |
| Department membership | `/members` | `dept_members` | `dept.members.*` |
| Department responsibilities | `/responsibilities` | `dept_responsibilities` | `dept.responsibilities.*` |
| Department objectives | `/objectives` | `dept_objectives` | `dept.objectives.*` |
| Cross-department handovers | `/cross-department-requests` | `dept_cross_department_requests` | `dept.cross-department-requests.*` |

## 3. Remaining work

### 3.1 Integrations (`integrations/`)

Not built — the domain spec has no external provider requirements (no email, calendar, document storage, finance or sports-data integrations are implied by the route/table mapping). Revisit only if the spec gains notification or document-sync requirements; if so mirror `academy-youth-development/integrations/` (provider ports + clients + `factory.ts` + `health.ts`).

### 3.2 Cross-module event consumption

- Other modules can consume `dept.*` events through their own foreign-outbox consumers (pattern: `squad-player-coordination/events/academy-promotion.consumer.ts`).
- This module currently emits but does not consume upstream events. If the spec later requires reacting to staff/people changes from `staff-management-human-resources` or similar, add a `foreign-outbox.ts` + consumer handlers mirroring the academy runtime.

### 3.3 Main-server wiring (`modules/index.ts`)

`index.ts` already exports `createDepartmentManagementJobSystem`, `departmentManagementJobHandlers`, events, utils and service configurators — but `modules/index.ts` (owned by the platform, not this module) does not yet:

- call `configureDepartmentManagementAccess()` inside the `database` block,
- start `createDepartmentManagementJobSystem(departmentManagementJobHandlers)` (or rely on the shared outbox relay),
- configure the module's `configureAuthentication`/`configureAuthorization`/`configureClubAccess` token verifier and checkers (same gap exists for every non-academy module today).

### 3.4 Documentation (`docs/`)

Only `docs/README.md` exists. Expand toward the academy doc tree when docs are prioritised: `api/` (openapi.yaml, error-responses — the `DEPT_*` error codes in `errors/error-codes.ts` are the contract), `database/`, `security/permissions-matrix.md`, `workflows/` (department lifecycle, membership, objective tracking, cross-department handover), `jobs/`, `events/`, `operations/`, `testing/`, `decisions/`.

### 3.5 Integration tests (`tests/integration/`)

Unit + route-security coverage exists. DB-backed integration tests (migrations + seeds + cross-module flows) remain, mirroring `academy-youth-development/tests/integration/`.

## 4. Domain rules enforced in services

- All queries scoped by `club_id`; client-supplied club context is never trusted.
- Departments: unique `code` per club (normalised uppercase), parent must exist/be active, no self-parenting or cycles, archiving blocked while active children exist; `active <-> archived`.
- Members: no duplicate active membership per (department, person); `active -> ended` is one-way; ended memberships are immutable; re-adding after `ended` is allowed.
- Responsibilities: create/move requires an active department.
- Objectives: `open -> in_progress -> achieved|dropped` (open may also go straight to achieved/dropped); achieved/dropped are terminal.
- Cross-department requests: `open -> accepted|declined`, `accepted -> completed`; departments fixed once accepted; both departments must be active and distinct.
- Every mutation writes `dept_audit_logs` via middleware/audit repository and appends a `dept.*` event to `dept_event_outbox` inside the same transaction.
