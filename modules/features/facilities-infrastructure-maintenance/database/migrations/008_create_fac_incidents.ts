export const migration = {
  id: "008_create_fac_incidents",
  name: "Create fac_incidents",
  up: [
    `CREATE TABLE fac_incidents (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      facility_id uuid,
      title text NOT NULL,
      description text,
      occurred_at timestamptz,
      status text NOT NULL DEFAULT 'reported' CHECK (status IN ('reported', 'investigating', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fac_incidents_club_idx ON fac_incidents (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS fac_incidents"],
} as const;
