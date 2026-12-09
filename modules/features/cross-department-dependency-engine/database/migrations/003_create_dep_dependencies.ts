export const migration = {
  id: "003_create_dep_dependencies",
  name: "Create dep_dependencies",
  up: [
    `CREATE TABLE dep_dependencies (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      from_task_id uuid,
      to_task_id uuid,
      department_id uuid,
      status text NOT NULL DEFAULT 'waiting'
        CHECK (status IN ('waiting', 'satisfied', 'blocked')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX dep_dependencies_club_idx ON dep_dependencies (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS dep_dependencies"],
} as const;
