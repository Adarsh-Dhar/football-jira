# Decisions

- **No metric engines**: sensor analysis, load modelling and
  fitness scoring stay in dedicated sports-science systems;
  this module stores references and workflow state only.
- **Shared database**: reuses the academy `SqlClient` /
  `configureDatabase` pool like every other module; no
  module-local DB layer.
- **Status in update payloads**: `updateSchema` on
  stateful resources accepts an optional `status` enum so the
  existing PATCH routes drive the state machines.
- **Outbox extension**: migration 013 adds
  `status`/`attempts`/`next_attempt_at`/`last_error` to
  `perf_event_outbox`, mirroring `fixt_event_outbox`, so the
  relay can lease and retry deliveries.
- **Squad-selection advisory**: workload-alert events are
  mirrored into `perf_audit_logs` as advisories rather than
  writing into `fixture-matchweek-manager` tables (module
  boundary).
