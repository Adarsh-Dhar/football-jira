export const migration = {
  id: "011_create_hr_offboarding_tasks",
  name: "Create hr_offboarding_tasks",
  up: [
    `CREATE TABLE hr_offboarding_tasks (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      staff_id uuid NOT NULL,
      title text NOT NULL,
      due_on date,
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'done')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX hr_offboarding_tasks_club_idx ON hr_offboarding_tasks (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS hr_offboarding_tasks"],
} as const;
