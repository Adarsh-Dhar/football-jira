export const migration = {
  id: "001_create_fixt_competitions",
  name: "Create fixt_competitions",
  up: [
    `CREATE TABLE fixt_competitions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      season text NOT NULL,
      competition_type text,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fixt_competitions_club_idx ON fixt_competitions (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS fixt_competitions"],
} as const;
