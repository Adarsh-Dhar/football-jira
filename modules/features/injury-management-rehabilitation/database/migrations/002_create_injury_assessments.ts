export const migration = {
  id: "002_create_injury_assessments",
  name: "Create injury_assessments",
  up: [
    `CREATE TABLE injury_assessments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      injury_id uuid NOT NULL,
      scheduled_at timestamptz NOT NULL,
      clinician_id uuid,
      status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX injury_assessments_club_idx ON injury_assessments (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS injury_assessments"],
} as const;
