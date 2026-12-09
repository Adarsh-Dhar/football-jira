export const migration = {
  id: "013_create_development_goals",
  name: "Create development_goals",
  up: [
    `CREATE TABLE development_goals (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      plan_id uuid NOT NULL
        REFERENCES development_plans (id) ON DELETE CASCADE,
      player_id uuid NOT NULL
        REFERENCES academy_players (id) ON DELETE CASCADE,
      category text NOT NULL,
      title text NOT NULL,
      description text,
      target_date date,
      status text NOT NULL DEFAULT 'not_started',
      progress integer NOT NULL DEFAULT 0,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT development_goals_status_check
        CHECK (status IN (
          'not_started', 'in_progress', 'achieved',
          'partially_achieved', 'abandoned'
        )),
      CONSTRAINT development_goals_progress_check
        CHECK (progress >= 0 AND progress <= 100)
    )`,
    `CREATE INDEX development_goals_plan_idx
      ON development_goals (plan_id, status)`,
    `CREATE INDEX development_goals_player_idx
      ON development_goals (player_id)`,
    `CREATE INDEX development_goals_club_idx
      ON development_goals (club_id)`,
  ],
  down: [
    "DROP TABLE IF EXISTS development_goals",
  ],
} as const;
