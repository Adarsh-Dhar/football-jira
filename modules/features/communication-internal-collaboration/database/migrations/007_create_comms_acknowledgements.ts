export const migration = {
  id: "007_create_comms_acknowledgements",
  name: "Create comms_acknowledgements",
  up: [
    `CREATE TABLE comms_acknowledgements (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      subject_id uuid,
      user_id uuid,
      acknowledged_at timestamptz,
      status text NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'acknowledged')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX comms_acknowledgements_club_idx ON comms_acknowledgements (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS comms_acknowledgements"],
} as const;
