export const migration = {
  id: "003_create_dept_responsibilities",
  name: "Create dept_responsibilities",
  up: [
    `CREATE TABLE dept_responsibilities (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      department_id uuid NOT NULL,
      title text NOT NULL,
      description text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX dept_responsibilities_club_idx ON dept_responsibilities (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS dept_responsibilities"],
} as const;
