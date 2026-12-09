export const migration = {
  id: "006_create_fac_assets",
  name: "Create fac_assets",
  up: [
    `CREATE TABLE fac_assets (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      asset_tag text,
      category text,
      location text,
      status text NOT NULL DEFAULT 'in_service' CHECK (status IN ('in_service', 'repair', 'retired')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fac_assets_club_idx ON fac_assets (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS fac_assets"],
} as const;
