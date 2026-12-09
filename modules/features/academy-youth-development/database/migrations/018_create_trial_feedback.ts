export const migration = {
  id: "018_create_trial_feedback",
  name: "Create trial_feedback",
  up: [
    `CREATE TABLE trial_feedback (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      trial_id uuid NOT NULL
        REFERENCES trials (id) ON DELETE CASCADE,
      assessor_id uuid NOT NULL,
      scores jsonb NOT NULL DEFAULT '{}'::jsonb,
      technical_notes text,
      tactical_notes text,
      physical_notes text,
      recommendation text,
      submitted_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX trial_feedback_trial_idx
      ON trial_feedback (trial_id)`,
    `CREATE INDEX trial_feedback_club_idx
      ON trial_feedback (club_id)`,
  ],
  down: [
    "DROP TABLE IF EXISTS trial_feedback",
  ],
} as const;
