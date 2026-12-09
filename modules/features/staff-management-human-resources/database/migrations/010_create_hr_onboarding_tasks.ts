export const migration = {
  id: "010_create_hr_onboarding_tasks",
  name: "Create hr_onboarding_tasks",
  up: [
    `CREATE TABLE hr_onboarding_tasks (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      staff_id uuid NOT NULL,
      title text NOT NULL,
      due_on date,
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'done')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX hr_onboarding_tasks_club_idx ON hr_onboarding_tasks (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS hr_onboarding_tasks"],
} as const;
