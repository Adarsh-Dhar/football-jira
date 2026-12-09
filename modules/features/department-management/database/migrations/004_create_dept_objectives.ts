export const migration = {
  id: "004_create_dept_objectives",
  name: "Create dept_objectives",
  up: [
    `CREATE TABLE dept_objectives (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      department_id uuid NOT NULL,
      title text NOT NULL,
      due_on date,
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'achieved', 'dropped')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX dept_objectives_club_idx ON dept_objectives (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS dept_objectives"],
} as const;
