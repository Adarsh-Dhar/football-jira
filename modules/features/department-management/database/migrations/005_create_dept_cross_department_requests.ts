export const migration = {
  id: "005_create_dept_cross_department_requests",
  name: "Create dept_cross_department_requests",
  up: [
    `CREATE TABLE dept_cross_department_requests (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      from_department_id uuid NOT NULL,
      to_department_id uuid NOT NULL,
      title text NOT NULL,
      due_on date,
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'accepted', 'completed', 'declined')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX dept_cross_department_requests_club_idx ON dept_cross_department_requests (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS dept_cross_department_requests"],
} as const;
