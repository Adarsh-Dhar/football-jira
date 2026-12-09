export const migration = {
  id: "007_create_disc_exemptions",
  name: "Create disc_exemptions",
  up: [
    `CREATE TABLE disc_exemptions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid,
      sanction_id uuid,
      reason text NOT NULL,
      status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'approved', 'rejected')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX disc_exemptions_club_idx ON disc_exemptions (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS disc_exemptions"],
} as const;
