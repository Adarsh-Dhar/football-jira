export const migration = {
  id: "012_create_development_plans",
  name: "Create development_plans",
  up: [
    `CREATE TABLE development_plans (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL
        REFERENCES academy_players (id) ON DELETE CASCADE,
      coach_id uuid REFERENCES academy_coaches (id) ON DELETE SET NULL,
      title text NOT NULL,
      period_start date NOT NULL,
      period_end date NOT NULL,
      status text NOT NULL DEFAULT 'active',
      created_by uuid,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT development_plans_status_check
        CHECK (status IN ('draft', 'active', 'completed', 'archived')),
      CONSTRAINT development_plans_period_check
        CHECK (period_end >= period_start)
    )`,
    `CREATE INDEX development_plans_player_idx
      ON development_plans (player_id, status)`,
    `CREATE INDEX development_plans_club_idx
      ON development_plans (club_id)`,
  ],
  down: [
    "DROP TABLE IF EXISTS development_plans",
  ],
} as const;
