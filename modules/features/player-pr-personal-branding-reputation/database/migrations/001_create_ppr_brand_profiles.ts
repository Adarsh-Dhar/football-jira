export const migration = {
  id: "001_create_ppr_brand_profiles",
  name: "Create ppr_brand_profiles",
  up: [
    `CREATE TABLE ppr_brand_profiles (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      positioning text,
      strategy_ref text,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ppr_brand_profiles_club_idx ON ppr_brand_profiles (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ppr_brand_profiles"],
} as const;
