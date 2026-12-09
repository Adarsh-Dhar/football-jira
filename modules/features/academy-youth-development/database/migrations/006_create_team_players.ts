export const migration = {
  id: "006_create_team_players",
  name: "Create team_players",
  up: [
    `CREATE TABLE team_players (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      team_id uuid NOT NULL
        REFERENCES academy_teams (id) ON DELETE CASCADE,
      player_id uuid NOT NULL
        REFERENCES academy_players (id) ON DELETE CASCADE,
      jersey_number integer,
      role text NOT NULL DEFAULT 'player',
      joined_at timestamptz NOT NULL DEFAULT now(),
      left_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT team_players_unique
        UNIQUE (team_id, player_id),
      CONSTRAINT team_players_jersey_check
        CHECK (jersey_number IS NULL OR (jersey_number >= 1 AND jersey_number <= 99))
    )`,
    `CREATE INDEX team_players_team_idx
      ON team_players (team_id) WHERE left_at IS NULL`,
    `CREATE INDEX team_players_player_idx
      ON team_players (player_id) WHERE left_at IS NULL`,
    `CREATE INDEX team_players_club_idx
      ON team_players (club_id)`,
  ],
  down: [
    "DROP TABLE IF EXISTS team_players",
  ],
} as const;
