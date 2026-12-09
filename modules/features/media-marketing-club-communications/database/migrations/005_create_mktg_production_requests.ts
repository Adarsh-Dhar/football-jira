export const migration = {
  id: "005_create_mktg_production_requests",
  name: "Create mktg_production_requests",
  up: [
    `CREATE TABLE mktg_production_requests (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      request_type text,
      due_on date,
      status text NOT NULL DEFAULT 'requested'
        CHECK (status IN ('requested', 'assigned', 'delivered')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX mktg_production_requests_club_idx ON mktg_production_requests (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS mktg_production_requests"],
} as const;
