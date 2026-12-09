export const migration = {
  id: "001_create_dept_departments",
  name: "Create dept_departments",
  up: [
    `CREATE TABLE dept_departments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      code text NOT NULL,
      head_id uuid,
      parent_id uuid,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX dept_departments_club_idx ON dept_departments (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS dept_departments"],
} as const;
