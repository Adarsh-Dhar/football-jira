export const migration = {
  id: "005_create_injury_rehab_sessions",
  name: "Create injury_rehab_sessions",
  up: [
    `CREATE TABLE injury_rehab_sessions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      rehab_plan_id uuid NOT NULL,
      scheduled_at timestamptz NOT NULL,
      status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'attended', 'missed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX injury_rehab_sessions_club_idx ON injury_rehab_sessions (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS injury_rehab_sessions"],
} as const;
