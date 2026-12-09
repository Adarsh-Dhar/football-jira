export const migration = {
  id: "003_create_autom_proposed_actions",
  name: "Create autom_proposed_actions",
  up: [
    `CREATE TABLE autom_proposed_actions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      run_id uuid,
      action_type text,
      decided_by_id uuid,
      status text NOT NULL DEFAULT 'proposed'
        CHECK (status IN ('proposed', 'approved', 'rejected')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX autom_proposed_actions_club_idx ON autom_proposed_actions (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS autom_proposed_actions"],
} as const;
