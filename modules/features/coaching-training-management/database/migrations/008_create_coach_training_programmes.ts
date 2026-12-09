export const migration = {
  id: "008_create_coach_training_programmes",
  name: "Create coach_training_programmes",
  up: [
    `CREATE TABLE coach_training_programmes (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      start_on date NOT NULL,
      end_on date NOT NULL,
      matchweek_ref text,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'completed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX coach_training_programmes_club_idx ON coach_training_programmes (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS coach_training_programmes"],
} as const;
