# Architecture

team culture social activities team bonding follows the layered module architecture shared by every
Matchday OS feature module.

## Layers

1. **Routes** (`routes/`) — Express routers per domain. Each router
   applies `authenticate()` + `requireClubContext()` once, then
   per-endpoint `requirePermission`, `validateBody/Query/Params`,
   `idempotency` (mutations) and `auditAccess/auditMutation`.
2. **Controllers** (`controllers/`) — thin adapters: parse request,
   call the service, shape the `{ data }` / `{ data, meta }`
   response.
3. **Services** (`services/`) — business logic, club scoping,
   validation, status state machines (`utils/status.utils.ts`),
   audit writes and domain-event emission.
4. **Repositories** (`repositories/`) — SQL only. Row types mirror
   table columns; mappers convert to camelCase domain objects.
5. **Database** (`database/`) — numbered migrations plus seeds.
   The shared pg pool is injected through the academy module's
   `configureDatabase()` hook.

## Events

Mutations append to `culture_event_outbox` inside the same DB
transaction. `events/outbox-runtime.ts` claims pending rows
(`FOR UPDATE SKIP LOCKED`) and publishes them; the
`maintenance.outbox-dispatch` job runs the relay every minute.

## Jobs

`jobs/` contains the registry, runner, scheduler, task dispatcher
and per-domain job definitions. The central `modules/index.ts`
starts the module's job system at boot.

## Errors

`errors/` defines `HttpError`-based factories per domain
(`<PREFIX>_<DOMAIN>_NOT_FOUND`, `_INVALID_TRANSITION`, `_CONFLICT`,
`_INVALID_INPUT`) normalised by `middleware/errorHandler`.
