export const migration = {
  id: "003_create_fac_repair_requests",
  name: "Create fac_repair_requests",
  up: [
    `CREATE TABLE fac_repair_requests (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      facility_id uuid,
      title text NOT NULL,
      description text,
      priority text,
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'assigned', 'in_progress', 'resolved')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fac_repair_requests_club_idx ON fac_repair_requests (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS fac_repair_requests"],
} as const;
