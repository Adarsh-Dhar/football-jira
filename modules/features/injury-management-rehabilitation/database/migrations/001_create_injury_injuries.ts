export const migration = {
  id: "001_create_injury_injuries",
  name: "Create injury_injuries",
  up: [
    `CREATE TABLE injury_injuries (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      occurred_on date NOT NULL,
      location text,
      classification_ref text,
      status text NOT NULL DEFAULT 'reported' CHECK (status IN ('reported', 'assessing', 'rehabilitating', 'modified_training', 'recovered')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX injury_injuries_club_idx ON injury_injuries (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS injury_injuries"],
} as const;
