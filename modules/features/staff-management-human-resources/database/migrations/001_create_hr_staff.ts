export const migration = {
  id: "001_create_hr_staff",
  name: "Create hr_staff",
  up: [
    `CREATE TABLE hr_staff (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      full_name text NOT NULL,
      job_title text NOT NULL,
      department_id uuid,
      start_on date,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'on_leave', 'left')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX hr_staff_club_idx ON hr_staff (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS hr_staff"],
} as const;
