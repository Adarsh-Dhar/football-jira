export const migration = {
  id: "006_create_comms_escalations",
  name: "Create comms_escalations",
  up: [
    `CREATE TABLE comms_escalations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      raised_by_id uuid,
      owner_id uuid,
      severity text,
      status text NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'acknowledged', 'resolved')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX comms_escalations_club_idx ON comms_escalations (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS comms_escalations"],
} as const;
