export const migration = {
  id: "010_create_coach_event_outbox",
  name: "Create coach_event_outbox",
  up: [
    `CREATE TABLE coach_event_outbox (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), club_id uuid NOT NULL, event_type text NOT NULL, payload jsonb NOT NULL, published_at timestamptz, created_at timestamptz NOT NULL DEFAULT now())`
  ],
  down: ["DROP TABLE IF EXISTS coach_event_outbox"],
} as const;
