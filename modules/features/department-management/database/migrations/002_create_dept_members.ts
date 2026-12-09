export const migration = {
  id: "002_create_dept_members",
  name: "Create dept_members",
  up: [
    `CREATE TABLE dept_members (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      department_id uuid NOT NULL,
      person_id uuid NOT NULL,
      role_title text,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX dept_members_club_idx ON dept_members (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS dept_members"],
} as const;
