export const migration = {
  id: "009_create_fac_cleaning_schedules",
  name: "Create fac_cleaning_schedules",
  up: [
    `CREATE TABLE fac_cleaning_schedules (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      facility_id uuid NOT NULL,
      task text NOT NULL,
      scheduled_for date,
      status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'done')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fac_cleaning_schedules_club_idx ON fac_cleaning_schedules (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS fac_cleaning_schedules"],
} as const;
