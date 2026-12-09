export const migration = {
  id: "002_create_season_objectives",
  name: "Create season_objectives",
  up: [
    `CREATE TABLE season_objectives (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      season_id uuid,
      department_id uuid,
      owner_id uuid,
      status text NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'approved', 'achieved', 'missed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX season_objectives_club_idx ON season_objectives (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS season_objectives"],
} as const;
