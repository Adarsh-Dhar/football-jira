export const migration = {
  id: "005_create_hr_training_records",
  name: "Create hr_training_records",
  up: [
    `CREATE TABLE hr_training_records (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      staff_id uuid NOT NULL,
      course text NOT NULL,
      completed_on date,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX hr_training_records_club_idx ON hr_training_records (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS hr_training_records"],
} as const;
