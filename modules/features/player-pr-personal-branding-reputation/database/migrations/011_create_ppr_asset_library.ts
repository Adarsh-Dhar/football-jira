export const migration = {
  id: "011_create_ppr_asset_library",
  name: "Create ppr_asset_library",
  up: [
    `CREATE TABLE ppr_asset_library (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid,
      asset_type text NOT NULL,
      file_ref text,
      consent_ref text,
      status text NOT NULL DEFAULT 'pending_consent' CHECK (status IN ('pending_consent', 'approved', 'retired')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ppr_asset_library_club_idx ON ppr_asset_library (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ppr_asset_library"],
} as const;
