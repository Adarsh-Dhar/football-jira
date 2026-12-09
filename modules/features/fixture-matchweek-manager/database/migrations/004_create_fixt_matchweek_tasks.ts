export const migration = {
  id: "004_create_fixt_matchweek_tasks",
  name: "Create fixt_matchweek_tasks",
  up: [
    `CREATE TABLE fixt_matchweek_tasks (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      matchweek_id uuid NOT NULL,
      title text NOT NULL,
      department_id uuid,
      due_at timestamptz,
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'done', 'blocked')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fixt_matchweek_tasks_club_idx ON fixt_matchweek_tasks (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS fixt_matchweek_tasks"],
} as const;
