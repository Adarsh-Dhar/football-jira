export const migration = {
  id: "001_create_squad_players",
  name: "Create squad_players",
  up: [
    `CREATE TABLE squad_players (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      full_name text NOT NULL,
      squad_number integer,
      position text,
      date_of_birth date,
      nationality text,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'on_loan', 'inactive', 'departed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX squad_players_club_idx ON squad_players (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS squad_players"],
} as const;
