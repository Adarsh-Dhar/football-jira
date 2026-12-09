export const migration = {
  id: "010_create_injury_clearances",
  name: "Create injury_clearances",
  up: [
    `CREATE TABLE injury_clearances (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      injury_id uuid NOT NULL,
      player_id uuid NOT NULL,
      cleared_on date,
      status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'cleared', 'withheld')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX injury_clearances_club_idx ON injury_clearances (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS injury_clearances"],
} as const;
