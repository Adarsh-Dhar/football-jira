export const migration = {
  id: "004_create_processed_events",
  name: "Create processed_events for cross-module consumer idempotency",
  up: [
    `CREATE TABLE processed_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      consumer text NOT NULL,
      event_id text NOT NULL,
      club_id uuid,
      processed_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT processed_events_unique
        UNIQUE (consumer, event_id)
    )`,
    `CREATE INDEX processed_events_club_idx
      ON processed_events (club_id)`,
  ],
  down: ["DROP TABLE IF EXISTS processed_events"],
} as const;
