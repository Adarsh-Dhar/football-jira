export const migration = {
  id: "010_create_accom_event_outbox",
  name: "Create accom_event_outbox",
  up: [
    `CREATE TABLE accom_event_outbox (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), club_id uuid NOT NULL, event_type text NOT NULL, payload jsonb NOT NULL, published_at timestamptz, created_at timestamptz NOT NULL DEFAULT now())`
  ],
  down: ["DROP TABLE IF EXISTS accom_event_outbox"],
} as const;
