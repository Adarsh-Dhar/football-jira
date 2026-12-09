export const migration = {
  id: "004_create_sec_incidents",
  name: "Create sec_incidents",
  up: [
    `CREATE TABLE sec_incidents (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      severity text,
      location text,
      occurred_at timestamptz,
      status text NOT NULL DEFAULT 'reported'
        CHECK (status IN ('reported', 'investigating', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX sec_incidents_club_idx ON sec_incidents (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS sec_incidents"],
} as const;
