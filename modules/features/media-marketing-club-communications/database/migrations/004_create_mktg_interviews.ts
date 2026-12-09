export const migration = {
  id: "004_create_mktg_interviews",
  name: "Create mktg_interviews",
  up: [
    `CREATE TABLE mktg_interviews (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      player_id uuid,
      outlet text,
      starts_at timestamptz,
      status text NOT NULL DEFAULT 'requested'
        CHECK (status IN ('requested', 'confirmed', 'completed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX mktg_interviews_club_idx ON mktg_interviews (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS mktg_interviews"],
} as const;
