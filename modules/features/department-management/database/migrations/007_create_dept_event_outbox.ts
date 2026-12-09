export const migration = {
  id: "007_create_dept_event_outbox",
  name: "Create dept_event_outbox",
  up: [
    `CREATE TABLE dept_event_outbox (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), club_id uuid NOT NULL, event_type text NOT NULL, payload jsonb NOT NULL, published_at timestamptz, created_at timestamptz NOT NULL DEFAULT now())`
  ],
  down: ["DROP TABLE IF EXISTS dept_event_outbox"],
} as const;
