export const migration = {
  id: "002_create_fixt_fixtures",
  name: "Create fixt_fixtures",
  up: [
    `CREATE TABLE fixt_fixtures (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      competition_id uuid,
      opponent text NOT NULL,
      kickoff_at timestamptz NOT NULL,
      venue text,
      home_away text,
      status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'postponed', 'played', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fixt_fixtures_club_idx ON fixt_fixtures (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS fixt_fixtures"],
} as const;
