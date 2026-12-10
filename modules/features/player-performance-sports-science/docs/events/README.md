# Events

Event names are declared in `events/event-names.ts`
(`PERF_EVENT_NAMES`, prefix `perf.`). Every state change in
the services appends a typed event to `perf_event_outbox`
inside the same logical flow as the mutation.

Per-aggregate factories: `create<GpsImport|TrainingLoad|
WorkloadAlert|FitnessTest|FitnessResult|Programme|
Objective|ReviewMeeting|RecoveryActivity|MatchSummary>Event`.

## Runtime

`createPerfSportsScienceEventRuntime(db)` builds:

- `PerfEventBus` / `EventDispatcher` / `EventRegistry` -
  in-process pub/sub.
- `EventOutboxRelay` over `PostgresEventOutboxRepository` -
  leases pending rows (`FOR UPDATE SKIP LOCKED`), dispatches,
  marks `published`/`failed` with retry (`next_attempt_at`,
  `last_error`, max 10 attempts).
- Handlers: `audit.handler.ts` mirrors every event into
  `perf_audit_logs`; `workload-alert.handler.ts` writes a
  squad-selection advisory when a workload alert is raised.

Cross-module consumers (e.g. squad selection, notifications)
read `perf.*` events through their own outbox drains - see
`squad-player-coordination/events/*consumer.ts` for the
established foreign-outbox pattern.
