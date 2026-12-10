# Navigation and section 3 (Dependencies) — Implementation Guide

> **Module:** `cross-department-dependency-engine` — mounted at `/modules/cross-department-dependency-engine`
> **Reference implementation:** `academy-youth-development` — the only fully working module. Mirror its layering, conventions and file layout exactly.
> **Spec source:** `docs/README.md` maps every guide item to a route, table and access level. That table is the contract for this build.

## Status — what is implemented

| Layer | Status | Files |
|---|---|---|
| Database migrations | Done — 7 migrations (incl. outbox alignment `007_align_dep_event_outbox`) | `database/migrations/` |
| Routes | Done — fully wired (auth, permission, validation, idempotency, audit) | `routes/` |
| Schemas (zod) | Done — request/response contracts (+ `status` on update schemas for event-types/rules) | `schemas/` |
| Controllers | Done — real handlers, zero `pending()` | `controllers/` |
| Middleware | Done — shared set; `authorize.ts` now tags guards with `isDependencyEnginePermissionGuard` | `middleware/` |
| Permissions policy | Done | `policies/permissions.ts` |
| Errors | Done — full tree: codes, catalogue, factory, per-aggregate error files, barrel | `errors/` |
| Events | Done — names, types, registry/dispatcher/bus, outbox relay + runtime, per-aggregate factories, audit handler | `events/` |
| Services | Done — 4 services with club scoping, state machines, outbox events; lazy singletons via `getXService()` | `services/` |
| Repositories | Done — one per table + audit + event-outbox | `repositories/` |
| Jobs | Done — 14 jobs across 6 categories, full runner/scheduler/dispatcher stack, `createDependencyEngineJobSystem` + `dependencyEngineJobHandlers` | `jobs/` |
| Config / types / utils | Done — trimmed env/config, status-union types, transition utils | `config/`, `types/`, `utils/` |
| Seeds | Done — per-club event-type catalog + default dependency rules | `database/seeds/` |
| Tests | Done — `tests/unit/` fake SqlClient + 4 service test files + `route-security.test.ts` (22 tests, all passing) | `tests/unit/` |
| Module entry point | Done — exports job system, events, utils, services, `dependencyEngineConfig`; default router preserved; `configureDependencyEngineAccess()` self-wired | `index.ts` |

## Remaining work

### Integrations (`integrations/`)

Skipped deliberately: the domain spec (shared workflow events, dependency rules, cross-department dependencies, event dispatch) requires no external providers. If a future requirement adds provider sync (e.g. pushing occurrences to Jira/Slack), mirror `academy-youth-development/integrations/` (ports + clients + `factory.ts` + `health.ts`).

### Documentation (`docs/`)

`docs/README.md` is still the only doc. Expand toward the academy doc tree when time permits: `module-overview.md`, `architecture.md`, `api/` (openapi.yaml, error-responses documenting the `DEPENDENCY_ENGINE_*` codes), `database/`, `security/permissions-matrix.md`, `workflows/`, `jobs/`, `events/`, `operations/`, `testing/`.

### Main-server wiring (`modules/index.ts`)

`modules/index.ts` is owned outside this module and was not modified. To activate the job system and outbox relay at runtime, the composition root must additionally:

```ts
import {
  createDependencyEngineJobSystem,
  dependencyEngineJobHandlers,
} from "./features/cross-department-dependency-engine/jobs/index.ts";

const depJobs =
  database && process.env.DEPENDENCY_ENGINE_JOBS_ENABLED !== "false"
    ? createDependencyEngineJobSystem(dependencyEngineJobHandlers, {
        logger: console,
      })
    : null;
depJobs?.start();
```

and, for low-latency outbox dispatch, tick `createDependencyEngineEventRuntime(await getDatabaseClient()).relay.runOnce(n)` on an interval (same pattern as the academy relay at `modules/index.ts:186-219`). The DB pool itself is already shared via academy's `configureDatabase()`, and `configureDependencyEngineAccess()` is invoked by the module entry point, so routes work without further wiring.

### Integration tests (`tests/integration/`)

`tests/integration/` is empty. Add DB-backed workflow tests (e.g. occurrence → dispatch → outbox → audit) following `academy-youth-development/tests/integration/` when a test database is available (`npm run test:db`).

## Definition of done — checklist

- [x] Zero `pending()` imports remain in `controllers/`; every route returns real data.
- [x] Every table in `docs/README.md` has a repository and is exercised through its routes.
- [x] All mutations are idempotent (route middleware), audited (audit-access/audit-mutation middleware + `dep_audit_logs` writer + event audit handler) and emit outbox events.
- [x] `*.approve`-level permission enforced on `POST /dependencies/:id/resolve`; all routes carry permission guards (proven by `route-security.test.ts`).
- [x] Unit + route-security tests pass (`npm test`: 22/22 for this module).
- [x] Module compiles standalone (`npx tsc --noEmit`: zero errors in this module) and default router export is unchanged.
- [ ] Job system + outbox relay started by `modules/index.ts` (external wiring — see above).
- [ ] `docs/` expanded to the academy documentation structure.
- [ ] Integration tests added.
