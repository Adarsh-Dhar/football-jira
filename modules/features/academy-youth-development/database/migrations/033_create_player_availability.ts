export const migration = {
  id: "033_create_player_availability",
  name: "Create player_availability for cross-module availability signals",
  up: [
    `CREATE TABLE player_availability (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL
        REFERENCES academy_players (id) ON DELETE CASCADE,
      availability_status text NOT NULL
        CHECK (availability_status IN (
          'available', 'restricted', 'unavailable'
        )),
      source text NOT NULL,
      effective_from date,
      expected_return_on date,
      notes text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX player_availability_player_idx
      ON player_availability (club_id, player_id, created_at DESC)`,
  ],
  down: ["DROP TABLE IF EXISTS player_availability"],
} as const;
