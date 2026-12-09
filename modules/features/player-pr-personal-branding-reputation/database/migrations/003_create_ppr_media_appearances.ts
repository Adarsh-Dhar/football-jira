export const migration = {
  id: "003_create_ppr_media_appearances",
  name: "Create ppr_media_appearances",
  up: [
    `CREATE TABLE ppr_media_appearances (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      title text NOT NULL,
      starts_at timestamptz,
      status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'attended', 'missed', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ppr_media_appearances_club_idx ON ppr_media_appearances (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ppr_media_appearances"],
} as const;
