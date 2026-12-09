export const migration = {
  id: "001_create_ctr_contracts",
  name: "Create ctr_contracts",
  up: [
    `CREATE TABLE ctr_contracts (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      player_id uuid,
      starts_on date,
      expires_on date,
      document_key text,
      status text NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'approved', 'active', 'expired')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ctr_contracts_club_idx ON ctr_contracts (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ctr_contracts"],
} as const;
