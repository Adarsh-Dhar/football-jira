export const migration = {
  id: "005_create_sec_inspections",
  name: "Create sec_inspections",
  up: [
    `CREATE TABLE sec_inspections (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      facility_id uuid,
      due_on date,
      findings text,
      status text NOT NULL DEFAULT 'scheduled'
        CHECK (status IN ('scheduled', 'passed', 'failed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX sec_inspections_club_idx ON sec_inspections (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS sec_inspections"],
} as const;
