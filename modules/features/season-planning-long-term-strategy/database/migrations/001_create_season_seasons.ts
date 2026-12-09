export const migration = {
  id: "001_create_season_seasons",
  name: "Create season_seasons",
  up: [
    `CREATE TABLE season_seasons (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      starts_on date,
      ends_on date,
      status text NOT NULL DEFAULT 'planning'
        CHECK (status IN ('planning', 'active', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX season_seasons_club_idx ON season_seasons (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS season_seasons"],
} as const;
