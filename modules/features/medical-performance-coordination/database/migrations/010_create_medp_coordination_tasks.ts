export const migration = {
  id: "010_create_medp_coordination_tasks",
  name: "Create medp_coordination_tasks",
  up: [
    `CREATE TABLE medp_coordination_tasks (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      department_id uuid,
      due_on date,
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'done')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX medp_coordination_tasks_club_idx ON medp_coordination_tasks (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS medp_coordination_tasks"],
} as const;
