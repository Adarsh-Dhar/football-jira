export const migration = {
  id: "001_create_sec_access_passes",
  name: "Create sec_access_passes",
  up: [
    `CREATE TABLE sec_access_passes (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      holder_id uuid,
      area text,
      valid_from_at timestamptz,
      valid_to_at timestamptz,
      status text NOT NULL DEFAULT 'requested'
        CHECK (status IN ('requested', 'approved', 'revoked')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX sec_access_passes_club_idx ON sec_access_passes (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS sec_access_passes"],
} as const;
