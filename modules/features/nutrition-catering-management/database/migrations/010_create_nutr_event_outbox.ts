export const migration = {
  id: "010_create_nutr_event_outbox",
  name: "Create nutr_event_outbox",
  up: [
    `CREATE TABLE nutr_event_outbox (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), club_id uuid NOT NULL, event_type text NOT NULL, payload jsonb NOT NULL, published_at timestamptz, created_at timestamptz NOT NULL DEFAULT now())`
  ],
  down: ["DROP TABLE IF EXISTS nutr_event_outbox"],
} as const;
