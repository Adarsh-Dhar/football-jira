# Dependencies & Change Impact — Implementation Guide

> **Module:** `change-impact-engine` — mounted at `/modules/change-impact-engine`
> **Status:** implemented (services, repositories, events, jobs, seeds, unit tests).
> **Reference implementation:** `academy-youth-development` — mirrored for layering, conventions and file layout.
> **Spec source:** `docs/README.md` maps every guide item to a route, table and access level.

## 1. Current state — what exists

| Layer | Status | Files |
|---|---|---|
| Database migrations | Done — 9 migrations (change events, impact assessments, affected modules, action plans, rules, workflow templates, workflow runs, audit logs, event outbox) | `database/migrations/` |
| Routes | Done — fully wired (auth, permission, validation, idempotency, audit) | `routes/` |
| Schemas (zod) | Done — request/response contracts | `schemas/` |
| Controllers | Done — real handlers calling services | `controllers/` |
| Middleware | Done — shared set; permission guard tagged | `middleware/` |
| Permissions policy | Done — `impact.` prefix | `policies/permissions.ts` |
| Errors | Done — full tree (codes, catalogue, factory, per-aggregate errors, barrel) | `errors/` |
| Events | Done — outbox pattern, per-aggregate event factories, handlers, runtime | `events/` |
| Services | Done — 8 services (incl. `impact-engine.service.ts` orchestrator) + `configureChangeImpactAccess` | `services/` |
| Repositories | Done — 8 domain repos + audit + event-outbox | `repositories/` |
| Jobs | Done — job runner/scheduler/dispatcher stack + `createChangeImpactEngineJobSystem` + `impactJobHandlers` | `jobs/` |
| Config / types / utils | Done | `config/`, `types/`, `utils/` |
| Seeds | Done — shared workflow templates (e.g. New Player Onboarding) seeded per club | `database/seeds/` |
| Tests | Done — unit service tests + `route-security.test.ts` (all passing) | `tests/unit/` |
| Module entry point | Done — exports job system, events, types, migrations/seeds, `Permission`, `configureChangeImpactAccess`; default router preserved | `index.ts` |

## 2. Domain scope (from `docs/README.md`)

| Guide item | Route | Table |
|---|---|---|
| Event detection (player injured, match postponed, …) | `/change-events` | `impact_change_events` |
| Change impact assessment | `/impact-assessments` | `impact_impact_assessments` |
| Departments and modules affected | `/affected-modules` | `impact_affected_modules` |
| Coordinated follow-up work | `/action-plans` | `impact_action_plans` |
| Event-to-impact rules | `/rules` | `impact_rules` |
| Shared workflows (New Player Onboarding etc.) | `/workflow-templates`, `/workflow-runs` | `impact_workflow_templates`, `impact_workflow_runs` |

## 3. Remaining work

### 3.1 Integrations (`integrations/`)

Skipped deliberately: the spec implies no external providers. If change events must be ingested automatically from other modules' outboxes, that is event consumption (3.2), not an HTTP integration.

### 3.2 Cross-module event consumption — the core remaining piece

This module is the hub of the "shared workflows" spec: it must **consume** domain events published by every other module (`injury.*`, `fixt.*`, `squad.*`, `contract.*`, `disc.*`, `dept.*`, `staff.*`, …) to:

- auto-create `impact_change_events` (event detection),
- run matching `impact_rules` to produce `impact_assessments` and `impact_affected_modules`,
- spawn `impact_action_plans` and execute `impact_workflow_templates`/`workflow_runs` (e.g. New Player Onboarding coordinating contracts, medical, travel, kit, PR).

Not yet built: the ingestion path — either (a) HTTP endpoints other modules call, or (b) a `foreign-outbox`-style consumer per producer module mirroring `squad-player-coordination/events/academy-promotion.consumer.ts` and the academy `handlers/external-status.consumer.ts`. The outbox relay (`events/outbox-runtime.ts`) and job handlers (`jobs/change-events`, `jobs/assessments`, `jobs/rules`, `jobs/workflows`, `jobs/outbox`) are in place to support it.

### 3.3 Main-server wiring (`modules/index.ts`)

`index.ts` exports `createChangeImpactEngineJobSystem`, `impactJobHandlers`, events, types and `configureChangeImpactAccess`, but `modules/index.ts` (platform-owned) does not yet invoke the configure function or start the job system — same gap as every non-academy module; handled once centrally.

### 3.4 Documentation (`docs/`)

Only `docs/README.md` exists. Expand toward the academy doc tree when prioritised: `api/`, `database/`, `security/permissions-matrix.md`, `workflows/` (change detection → assessment → action plan → workflow run), `events/` (consumed event catalogue), `jobs/`, `operations/`, `testing/`, `decisions/`.

### 3.5 Integration tests (`tests/integration/`)

Unit + route-security coverage exists. DB-backed integration tests (seeded workflow templates → run execution → outbox events) remain, mirroring `academy-youth-development/tests/integration/` (`npm run test:db`).

## 4. Domain rules enforced in services

- Change events progress strictly forward: `detected -> analysed -> actioned -> closed` (no skipping, no going back).
- Impact assessments: `draft -> complete` (terminal).
- Affected modules: `pending -> acknowledged|resolved`, `acknowledged -> resolved`; resolved is terminal.
- Action plans: `open -> in_progress|done|cancelled`, `in_progress -> done|cancelled`; done/cancelled terminal.
- Rules and workflow templates carry approval-gated changes per the permissions matrix (`impact.` / `impact.restricted.`).
- Workflow template `steps` payloads are validated (array of ordered steps) before persistence.
- Every mutation writes `impact_audit_logs` and appends an `impact.*` event to `impact_event_outbox` inside the same transaction.
