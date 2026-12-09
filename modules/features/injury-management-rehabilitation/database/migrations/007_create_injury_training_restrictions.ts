export const migration = {
  id: "007_create_injury_training_restrictions",
  name: "Create injury_training_restrictions",
  up: [
    `CREATE TABLE injury_training_restrictions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      injury_id uuid,
      permitted_activity text NOT NULL,
      effective_from date,
      effective_to date,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'lifted')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX injury_training_restrictions_club_idx ON injury_training_restrictions (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS injury_training_restrictions"],
} as const;
