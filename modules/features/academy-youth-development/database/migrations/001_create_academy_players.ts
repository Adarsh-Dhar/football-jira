export const migration = {
  id: "001_create_academy_players",
  name: "Create academy_players",
  up: [
    `CREATE TABLE academy_players (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      first_name text NOT NULL,
      last_name text NOT NULL,
      date_of_birth date NOT NULL,
      gender text,
      status text NOT NULL DEFAULT 'active',
      joined_at timestamptz NOT NULL DEFAULT now(),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT academy_players_status_check
        CHECK (status IN ('active', 'inactive', 'withdrawn', 'graduated'))
    )`,
    `CREATE INDEX academy_players_club_id_idx
      ON academy_players (club_id)`,
    `CREATE INDEX academy_players_club_status_idx
      ON academy_players (club_id, status)`,
    `CREATE INDEX academy_players_dob_idx
      ON academy_players (club_id, date_of_birth)`,
  ],
  down: [
    "DROP TABLE IF EXISTS academy_players",
  ],
} as const;
