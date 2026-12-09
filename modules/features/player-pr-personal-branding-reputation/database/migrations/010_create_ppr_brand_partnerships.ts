export const migration = {
  id: "010_create_ppr_brand_partnerships",
  name: "Create ppr_brand_partnerships",
  up: [
    `CREATE TABLE ppr_brand_partnerships (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      partner text NOT NULL,
      starts_on date,
      ends_on date,
      status text NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed', 'active', 'ended')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ppr_brand_partnerships_club_idx ON ppr_brand_partnerships (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ppr_brand_partnerships"],
} as const;
