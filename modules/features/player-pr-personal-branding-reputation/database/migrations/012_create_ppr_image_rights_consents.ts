export const migration = {
  id: "012_create_ppr_image_rights_consents",
  name: "Create ppr_image_rights_consents",
  up: [
    `CREATE TABLE ppr_image_rights_consents (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      scope text NOT NULL,
      expires_on date,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'withdrawn')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ppr_image_rights_consents_club_idx ON ppr_image_rights_consents (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ppr_image_rights_consents"],
} as const;
