export const migration = {
  id: "005_create_fac_inspections",
  name: "Create fac_inspections",
  up: [
    `CREATE TABLE fac_inspections (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      facility_id uuid NOT NULL,
      inspection_type text NOT NULL,
      inspected_on date,
      result text,
      status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'passed', 'failed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fac_inspections_club_idx ON fac_inspections (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS fac_inspections"],
} as const;
