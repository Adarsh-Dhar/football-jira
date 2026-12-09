export const migration = {
  id: "016_create_assessment_templates",
  name: "Create assessment_templates",
  up: [
    `CREATE TABLE assessment_templates (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid,
      name text NOT NULL,
      category text NOT NULL,
      age_group text,
      version integer NOT NULL DEFAULT 1,
      criteria jsonb NOT NULL DEFAULT '[]'::jsonb,
      scoring_rubric jsonb NOT NULL DEFAULT '{}'::jsonb,
      active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT assessment_templates_unique
        UNIQUE (club_id, name, version)
    )`,
    `CREATE INDEX assessment_templates_lookup_idx
      ON assessment_templates (category, age_group, active)`,
    `CREATE INDEX assessment_templates_club_idx
      ON assessment_templates (club_id)`,
  ],
  down: [
    "DROP TABLE IF EXISTS assessment_templates",
  ],
} as const;
