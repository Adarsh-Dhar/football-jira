export const migration = {
  id: "008_create_tact_decisions",
  name: "Create tact_decisions",
  up: [
    `CREATE TABLE tact_decisions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      context text,
      decided_on date,
      decision_maker_id uuid,
      status text NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed', 'approved', 'rejected', 'superseded')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX tact_decisions_club_idx ON tact_decisions (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS tact_decisions"],
} as const;
