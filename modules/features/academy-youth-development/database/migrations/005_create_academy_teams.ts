export const migration = {
  id: "005_create_academy_teams",
  name: "Create academy_teams",
  up: [
    `CREATE TABLE academy_teams (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      age_group text NOT NULL,
      category text NOT NULL DEFAULT 'academy',
      season text NOT NULL,
      status text NOT NULL DEFAULT 'active',
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT academy_teams_status_check
        CHECK (status IN ('active', 'inactive', 'disbanded')),
      CONSTRAINT academy_teams_unique_name
        UNIQUE (club_id, season, age_group, name)
    )`,
    `CREATE INDEX academy_teams_club_idx
      ON academy_teams (club_id, status)`,
  ],
  down: [
    "DROP TABLE IF EXISTS academy_teams",
  ],
} as const;
