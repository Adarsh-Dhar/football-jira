export const migration = {
  id: "011_create_rel_survey_responses",
  name: "Create rel_survey_responses",
  up: [
    `CREATE TABLE rel_survey_responses (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      survey_id uuid NOT NULL,
      responses jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX rel_survey_responses_club_idx ON rel_survey_responses (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS rel_survey_responses"],
} as const;
