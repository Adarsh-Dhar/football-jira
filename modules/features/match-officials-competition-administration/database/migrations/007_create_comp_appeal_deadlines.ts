export const migration = {
  id: "007_create_comp_appeal_deadlines",
  name: "Create comp_appeal_deadlines",
  up: [
    `CREATE TABLE comp_appeal_deadlines (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      notice_id uuid NOT NULL,
      due_on date NOT NULL,
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'submitted', 'expired')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX comp_appeal_deadlines_club_idx ON comp_appeal_deadlines (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS comp_appeal_deadlines"],
} as const;
