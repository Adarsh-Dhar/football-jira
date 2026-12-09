export const migration = {
  id: "015_create_assessments",
  name: "Create assessments",
  up: [
    `CREATE TABLE assessments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL
        REFERENCES academy_players (id) ON DELETE CASCADE,
      template_id uuid,
      assessor_id uuid NOT NULL,
      assessment_date date NOT NULL,
      overall_score numeric(5,2),
      status text NOT NULL DEFAULT 'draft',
      notes text,
      results jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT assessments_status_check
        CHECK (status IN ('draft', 'submitted', 'reviewed', 'archived'))
    )`,
    `CREATE INDEX assessments_player_idx
      ON assessments (player_id, assessment_date DESC)`,
    `CREATE INDEX assessments_club_idx
      ON assessments (club_id, status)`,
  ],
  down: [
    "DROP TABLE IF EXISTS assessments",
  ],
} as const;
