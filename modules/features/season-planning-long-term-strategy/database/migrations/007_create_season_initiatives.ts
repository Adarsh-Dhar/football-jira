export const migration = {
  id: "007_create_season_initiatives",
  name: "Create season_initiatives",
  up: [
    `CREATE TABLE season_initiatives (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      season_id uuid,
      owner_id uuid,
      due_on date,
      status text NOT NULL DEFAULT 'proposed'
        CHECK (status IN ('proposed', 'active', 'completed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX season_initiatives_club_idx ON season_initiatives (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS season_initiatives"],
} as const;
