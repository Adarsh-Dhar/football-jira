export const migration = {
  id: "009_create_injury_return_to_training",
  name: "Create injury_return_to_training",
  up: [
    `CREATE TABLE injury_return_to_training (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      injury_id uuid NOT NULL,
      stage text NOT NULL,
      planned_on date,
      status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'in_progress', 'completed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX injury_return_to_training_club_idx ON injury_return_to_training (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS injury_return_to_training"],
} as const;
