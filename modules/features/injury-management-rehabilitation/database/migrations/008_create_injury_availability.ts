export const migration = {
  id: "008_create_injury_availability",
  name: "Create injury_availability",
  up: [
    `CREATE TABLE injury_availability (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      availability_status text NOT NULL,
      effective_from date,
      expected_return_on date,
      status text NOT NULL DEFAULT 'current' CHECK (status IN ('current', 'superseded')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX injury_availability_club_idx ON injury_availability (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS injury_availability"],
} as const;
