export const migration = {
  id: "004_create_elig_suspension_matches",
  name: "Create elig_suspension_matches",
  up: [
    `CREATE TABLE elig_suspension_matches (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      suspension_id uuid NOT NULL,
      fixture_id uuid NOT NULL,
      served boolean,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX elig_suspension_matches_club_idx ON elig_suspension_matches (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS elig_suspension_matches"],
} as const;
