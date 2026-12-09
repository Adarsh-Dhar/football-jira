export const migration = {
  id: "010_create_training_plans",
  name: "Create training_plans",
  up: [
    `CREATE TABLE training_plans (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      team_id uuid NOT NULL
        REFERENCES academy_teams (id) ON DELETE CASCADE,
      title text NOT NULL,
      period_start date NOT NULL,
      period_end date NOT NULL,
      objectives jsonb NOT NULL DEFAULT '[]'::jsonb,
      status text NOT NULL DEFAULT 'draft',
      created_by uuid,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT training_plans_status_check
        CHECK (status IN ('draft', 'active', 'completed', 'archived')),
      CONSTRAINT training_plans_period_check
        CHECK (period_end >= period_start)
    )`,
    `CREATE INDEX training_plans_team_idx
      ON training_plans (team_id, status)`,
    `CREATE INDEX training_plans_club_idx
      ON training_plans (club_id)`,
  ],
  down: [
    "DROP TABLE IF EXISTS training_plans",
  ],
} as const;
