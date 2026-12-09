export const migration = {
  id: "002_create_dep_dependency_rules",
  name: "Create dep_dependency_rules",
  up: [
    `CREATE TABLE dep_dependency_rules (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      event_type_id uuid,
      department_id uuid,
      task_template text,
      status text NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'active', 'retired')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX dep_dependency_rules_club_idx ON dep_dependency_rules (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS dep_dependency_rules"],
} as const;
