export const migration = {
  id: "005_create_fixt_kickoff_changes",
  name: "Create fixt_kickoff_changes",
  up: [
    `CREATE TABLE fixt_kickoff_changes (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      fixture_id uuid NOT NULL,
      previous_kickoff timestamptz,
      new_kickoff timestamptz NOT NULL,
      reason text,
      status text NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed', 'confirmed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fixt_kickoff_changes_club_idx ON fixt_kickoff_changes (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS fixt_kickoff_changes"],
} as const;
