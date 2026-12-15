// Shared event relay bookkeeping.
//
// The central shared relay (shared/events/relay.ts) drains every
// module <prefix>_event_outbox for SHARED consumers only; module
// relays keep owning published_at/status for module-local
// consumers. These two tables give the shared relay its own
// per-row state so it never mutates producer outbox rows:
//
//   shared_event_relay_attempts - in-flight/retry state per
//     (source_table, row_id). A row is claimed by stamping
//     claimed_until; dispatch failures bump attempts and push
//     next_attempt_at out with exponential backoff.
//   shared_event_relay_log - terminal record per (source_table,
//     row_id): delivered, no_consumers, dead_lettered or
//     malformed. Rows in the log are never scanned again.
//
// Both carry club_id so the generic club_isolation RLS policy
// scopes them per tenant like every other club table.

export const migration = {
  id: "013_shared_event_relay",
  name: "Shared event relay attempt and completion tracking",
  up: [
    `CREATE TABLE shared_event_relay_attempts (
      source_table text NOT NULL,
      row_id uuid NOT NULL,
      club_id uuid,
      attempts integer NOT NULL DEFAULT 0,
      next_attempt_at timestamptz NOT NULL DEFAULT now(),
      claimed_until timestamptz,
      last_error text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (source_table, row_id)
    )`,
    `CREATE INDEX shared_event_relay_attempts_due_idx
       ON shared_event_relay_attempts (source_table, next_attempt_at)`,

    `CREATE TABLE shared_event_relay_log (
      source_table text NOT NULL,
      row_id uuid NOT NULL,
      club_id uuid,
      event_id text,
      event_name text,
      outcome text NOT NULL
        CHECK (outcome IN ('delivered', 'no_consumers', 'dead_lettered', 'malformed')),
      detail jsonb,
      processed_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (source_table, row_id)
    )`,
    `CREATE INDEX shared_event_relay_log_club_idx
       ON shared_event_relay_log (club_id, processed_at)`,
  ],
  down: [
    "DROP TABLE IF EXISTS shared_event_relay_log",
    "DROP TABLE IF EXISTS shared_event_relay_attempts",
  ],
} as const;
