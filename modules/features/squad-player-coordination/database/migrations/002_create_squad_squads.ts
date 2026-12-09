export const migration = {
  id: "002_create_squad_squads",
  name: "Create squad_squads",
  up: [
    `CREATE TABLE squad_squads (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      season text NOT NULL,
      squad_type text,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX squad_squads_club_idx ON squad_squads (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS squad_squads"],
} as const;
