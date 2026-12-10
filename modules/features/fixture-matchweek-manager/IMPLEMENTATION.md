# Fixtures & Matchweeks — Implementation Guide

> **Module:** `fixture-matchweek-manager` — mounted at `/modules/fixture-matchweek-manager`
> **Status:** implemented (services, repositories, events, jobs, seeds, unit tests).
> **Reference implementation:** `academy-youth-development` — mirrored for layering, conventions and file layout.
> **Spec source:** `docs/README.md` maps every guide item to a route, table and access level.

## 1. Current state — what exists

| Layer | Status | Files |
|---|---|---|
| Database migrations | Done — 11 migrations (competitions, fixtures, matchweeks, matchweek tasks, kickoff changes, matchday squads, match reports, audit logs, event outbox, reference data) | `database/migrations/` |
| Routes | Done — fully wired (auth, permission, validation, idempotency, audit) | `routes/` |
| Schemas (zod) | Done — request/response contracts | `schemas/` |
| Controllers | Done — real handlers calling services | `controllers/` |
| Middleware | Done — shared set; permission guard tagged `isFixturePermissionGuard` | `middleware/` |
| Permissions policy | Done — `fixt.` prefix | `policies/permissions.ts` |
| Errors | Done — full tree (codes, catalogue, factory, per-aggregate errors, barrel) | `errors/` |
| Events | Done — outbox pattern, per-aggregate event factories (`fixt.*` names), handlers, runtime | `events/` |
| Services | Done — 7 aggregates + `configureFixtureMatchweekAccess` | `services/` |
| Repositories | Done — 7 domain repos + audit + event-outbox + reference-data | `repositories/` |
| Jobs | Done — job runner/scheduler/dispatcher stack + `createFixtureMatchweekJobSystem` + `fixtureMatchweekJobHandlers` | `jobs/` |
| Config / types / utils | Done — trimmed config set, status-transition utils (`utils/status.utils.ts`), shared helpers | `config/`, `types/`, `utils/` |
| Seeds | Done — status/category reference seeds into `fixt_reference_data` | `database/seeds/` |
| Tests | Done — unit service tests + `route-security.test.ts` (23 tests, all passing) | `tests/unit/` |
| Module entry point | Done — exports job system, events, utils, services, `configureFixtureMatchweekAccess`; default router preserved | `index.ts` |

## 2. Domain scope (from `docs/README.md`)

| Guide item | Route | Table |
|---|---|---|
| Competition registration / fixture administration | `/competitions`, `/fixtures` | `fixt_competitions`, `fixt_fixtures` |
| Matchweeks and matchweek tasks | `/matchweeks`, `/matchweek-tasks` | `fixt_matchweeks`, `fixt_matchweek_tasks` |
| Kickoff changes | `/kickoff-changes` | `fixt_kickoff_changes` |
| Matchday squad selection & approval | `/matchday-squads` | `fixt_matchday_squads` |
| Match reports | `/match-reports` | `fixt_match_reports` |

## 3. Remaining work

### 3.1 Integrations (`integrations/`)

Skipped deliberately: the spec implies no external providers. If fixture data must sync from an external competition calendar or the match report must push to `media-marketing-club-communications`, add provider ports mirroring `academy-youth-development/integrations/`.

### 3.2 Cross-module event consumption

This module **emits** `fixt.*` events (fixture created/scheduled/rescheduled/postponed/reinstated/played/cancelled, matchweek activated/completed, kickoff-change confirmed, squad approved/rejected, match report finalised) — these are the kickoff-change/postponement signals `travel-*`, `nutrition-catering-management`, `media-*` and `kit-equipment-management` will consume via their own foreign-outbox consumers.

Still to add here: **consuming** upstream events — e.g. squad availability from `injury-management-rehabilitation`/`squad-player-coordination` feeding matchday-squad eligibility checks, and competition rule changes from `match-officials-competition-administration`. Add `foreign-outbox` consumers mirroring `squad-player-coordination/events/academy-promotion.consumer.ts` when those modules publish.

### 3.3 Main-server wiring (`modules/index.ts`)

`index.ts` exports `createFixtureMatchweekJobSystem`, `fixtureMatchweekJobHandlers`, events, utils and `configureFixtureMatchweekAccess`, but `modules/index.ts` (platform-owned) does not yet call the configure function inside the `database` block or start the job system — same gap as every non-academy module; handled once centrally.

### 3.4 Documentation (`docs/`)

Only `docs/README.md` exists. Expand toward the academy doc tree when prioritised: `api/` (openapi.yaml, error-responses for the `FIXTURE_*` codes), `database/`, `security/permissions-matrix.md`, `workflows/` (fixture lifecycle, matchweek lifecycle, kickoff-change approval, squad selection/approval, match reporting), `jobs/`, `events/`, `operations/`, `testing/`, `decisions/`.

### 3.5 Integration tests (`tests/integration/`)

Unit + route-security coverage exists (incl. the fake-SqlClient aliasing fix). DB-backed integration tests (migrations + seeds + full fixture→matchweek→report flows) remain, mirroring `academy-youth-development/tests/integration/` (`npm run test:db`).

## 4. Domain rules enforced in services

State machines live in `utils/status.utils.ts`:

- Fixtures: `scheduled -> postponed|played|cancelled`, `postponed -> scheduled|cancelled`; played/cancelled are terminal.
- Competitions: `active -> completed` (terminal).
- Matchweeks: `planning -> active|completed`, `active -> completed`; completed is immutable.
- Matchweek tasks: `open -> done|blocked`, `blocked -> open|done`, `done -> open`.
- Kickoff changes: `proposed -> confirmed`; only fixtures in `scheduled`/`postponed` accept proposals; one open proposal per fixture; confirming applies the new kickoff to the fixture and emits `fixt.fixture.rescheduled` + `fixt.kickoff_change.confirmed`.
- Matchday squads: selection only for `scheduled`/`postponed` fixtures; approval `pending -> approved|rejected` once; roles include captain/vice-captain/bench/excluded.
- Match reports: `draft -> final` (terminal).
- A kickoff change on a live fixture is recorded as a confirmed `fixt_kickoff_changes` row so travel/nutrition/media/kit consumers see a single audit trail.
- Every mutation writes `fixt_audit_logs` and appends a `fixt.*` event to `fixt_event_outbox` inside the same transaction.
