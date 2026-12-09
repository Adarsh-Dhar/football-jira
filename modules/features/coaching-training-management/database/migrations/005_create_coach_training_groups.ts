export const migration = {
  id: "005_create_coach_training_groups",
  name: "Create coach_training_groups",
  up: [
    `CREATE TABLE coach_training_groups (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      coach_id uuid,
      description text,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX coach_training_groups_club_idx ON coach_training_groups (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS coach_training_groups"],
} as const;
