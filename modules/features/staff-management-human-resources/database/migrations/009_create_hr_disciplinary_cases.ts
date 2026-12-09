export const migration = {
  id: "009_create_hr_disciplinary_cases",
  name: "Create hr_disciplinary_cases",
  up: [
    `CREATE TABLE hr_disciplinary_cases (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      staff_id uuid NOT NULL,
      summary text NOT NULL,
      opened_on date,
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'hearing', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX hr_disciplinary_cases_club_idx ON hr_disciplinary_cases (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS hr_disciplinary_cases"],
} as const;
