export const migration = {
  id: "004_create_comms_action_items",
  name: "Create comms_action_items",
  up: [
    `CREATE TABLE comms_action_items (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      meeting_id uuid,
      owner_id uuid,
      due_on date,
      status text NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'done', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX comms_action_items_club_idx ON comms_action_items (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS comms_action_items"],
} as const;
