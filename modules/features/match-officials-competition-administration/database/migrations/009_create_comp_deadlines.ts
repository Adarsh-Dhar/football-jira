export const migration = {
  id: "009_create_comp_deadlines",
  name: "Create comp_deadlines",
  up: [
    `CREATE TABLE comp_deadlines (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      due_on date NOT NULL,
      status text NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'done', 'missed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX comp_deadlines_club_idx ON comp_deadlines (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS comp_deadlines"],
} as const;
