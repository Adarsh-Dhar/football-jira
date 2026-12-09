export const migration = {
  id: "003_create_squad_memberships",
  name: "Create squad_memberships",
  up: [
    `CREATE TABLE squad_memberships (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      squad_id uuid NOT NULL,
      player_id uuid NOT NULL,
      joined_on date,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX squad_memberships_club_idx ON squad_memberships (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS squad_memberships"],
} as const;
