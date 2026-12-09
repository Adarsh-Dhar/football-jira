export const migration = {
  id: "009_create_medp_system_links",
  name: "Create medp_system_links",
  up: [
    `CREATE TABLE medp_system_links (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      external_system text NOT NULL,
      external_ref text NOT NULL,
      player_id uuid,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX medp_system_links_club_idx ON medp_system_links (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS medp_system_links"],
} as const;
