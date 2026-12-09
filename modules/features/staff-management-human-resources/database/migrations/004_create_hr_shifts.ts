export const migration = {
  id: "004_create_hr_shifts",
  name: "Create hr_shifts",
  up: [
    `CREATE TABLE hr_shifts (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      staff_id uuid NOT NULL,
      shift_date date NOT NULL,
      start_time time,
      end_time time,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX hr_shifts_club_idx ON hr_shifts (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS hr_shifts"],
} as const;
