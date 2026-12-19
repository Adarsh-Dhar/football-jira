export const migration = {
  id: "016_scout_accounts_and_evaluations",
  name: "Scout accounts, assignment progress and structured report evaluations",
  up: [
    // Links a staff record (hr_staff) to the authenticated user
    // (platform_forge_user_access.internal_user_id) so the server can
    // resolve which scouting assignments and reports belong to the
    // caller without trusting client-supplied ids.
    `CREATE TABLE recruit_scout_accounts (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      staff_id uuid NOT NULL,
      user_id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT recruit_scout_accounts_staff_key UNIQUE (club_id, staff_id),
      CONSTRAINT recruit_scout_accounts_user_key UNIQUE (club_id, user_id)
    )`,
    `CREATE INDEX recruit_scout_accounts_user_idx
      ON recruit_scout_accounts (club_id, user_id)`,

    // Assignments gain an in-progress state plus the scout's
    // observation note and the completion timestamp.
    `ALTER TABLE recruit_scouting_assignments
       DROP CONSTRAINT recruit_scouting_assignments_status_check`,
    `ALTER TABLE recruit_scouting_assignments
       ADD CONSTRAINT recruit_scouting_assignments_status_check
       CHECK (status IN ('assigned', 'in_progress', 'completed', 'cancelled'))`,
    `ALTER TABLE recruit_scouting_assignments
       ADD COLUMN IF NOT EXISTS observation_note text,
       ADD COLUMN IF NOT EXISTS completed_at timestamptz`,

    // Structured evaluation: nine 1-10 ratings, free-text strengths /
    // weaknesses / match evidence, recommendation and confidence.
    // The legacy technical / tactical / summary columns stay so old
    // reports keep rendering.
    `ALTER TABLE recruit_scouting_reports
       ADD COLUMN IF NOT EXISTS assignment_id uuid,
       ADD COLUMN IF NOT EXISTS first_touch smallint,
       ADD COLUMN IF NOT EXISTS passing smallint,
       ADD COLUMN IF NOT EXISTS dribbling smallint,
       ADD COLUMN IF NOT EXISTS finishing smallint,
       ADD COLUMN IF NOT EXISTS tactical_understanding smallint,
       ADD COLUMN IF NOT EXISTS physical smallint,
       ADD COLUMN IF NOT EXISTS mental smallint,
       ADD COLUMN IF NOT EXISTS positional_suitability smallint,
       ADD COLUMN IF NOT EXISTS potential smallint,
       ADD COLUMN IF NOT EXISTS strengths text,
       ADD COLUMN IF NOT EXISTS weaknesses text,
       ADD COLUMN IF NOT EXISTS match_evidence text,
       ADD COLUMN IF NOT EXISTS recommendation text,
       ADD COLUMN IF NOT EXISTS confidence text,
       ADD COLUMN IF NOT EXISTS submitted_at timestamptz`,
    `ALTER TABLE recruit_scouting_reports
       ADD CONSTRAINT recruit_scouting_reports_rating_check
       CHECK (
         (first_touch IS NULL OR first_touch BETWEEN 1 AND 10) AND
         (passing IS NULL OR passing BETWEEN 1 AND 10) AND
         (dribbling IS NULL OR dribbling BETWEEN 1 AND 10) AND
         (finishing IS NULL OR finishing BETWEEN 1 AND 10) AND
         (tactical_understanding IS NULL OR tactical_understanding BETWEEN 1 AND 10) AND
         (physical IS NULL OR physical BETWEEN 1 AND 10) AND
         (mental IS NULL OR mental BETWEEN 1 AND 10) AND
         (positional_suitability IS NULL OR positional_suitability BETWEEN 1 AND 10) AND
         (potential IS NULL OR potential BETWEEN 1 AND 10)
       )`,
    `ALTER TABLE recruit_scouting_reports
       ADD CONSTRAINT recruit_scouting_reports_confidence_check
       CHECK (confidence IS NULL OR confidence IN ('low', 'medium', 'high'))`,
    `CREATE INDEX IF NOT EXISTS recruit_scouting_reports_target_idx
      ON recruit_scouting_reports (club_id, target_id)`,
    `CREATE INDEX IF NOT EXISTS recruit_scouting_reports_assignment_idx
      ON recruit_scouting_reports (club_id, assignment_id)`,
  ],
  down: [
    `DROP INDEX IF EXISTS recruit_scouting_reports_assignment_idx`,
    `DROP INDEX IF EXISTS recruit_scouting_reports_target_idx`,
    `ALTER TABLE recruit_scouting_reports
       DROP CONSTRAINT IF EXISTS recruit_scouting_reports_confidence_check`,
    `ALTER TABLE recruit_scouting_reports
       DROP CONSTRAINT IF EXISTS recruit_scouting_reports_rating_check`,
    `ALTER TABLE recruit_scouting_reports
       DROP COLUMN IF EXISTS submitted_at,
       DROP COLUMN IF EXISTS confidence,
       DROP COLUMN IF EXISTS recommendation,
       DROP COLUMN IF EXISTS match_evidence,
       DROP COLUMN IF EXISTS weaknesses,
       DROP COLUMN IF EXISTS strengths,
       DROP COLUMN IF EXISTS potential,
       DROP COLUMN IF EXISTS positional_suitability,
       DROP COLUMN IF EXISTS mental,
       DROP COLUMN IF EXISTS physical,
       DROP COLUMN IF EXISTS tactical_understanding,
       DROP COLUMN IF EXISTS finishing,
       DROP COLUMN IF EXISTS dribbling,
       DROP COLUMN IF EXISTS passing,
       DROP COLUMN IF EXISTS first_touch,
       DROP COLUMN IF EXISTS assignment_id`,
    `ALTER TABLE recruit_scouting_assignments
       DROP COLUMN IF EXISTS completed_at,
       DROP COLUMN IF EXISTS observation_note`,
    `ALTER TABLE recruit_scouting_assignments
       DROP CONSTRAINT recruit_scouting_assignments_status_check`,
    `ALTER TABLE recruit_scouting_assignments
       ADD CONSTRAINT recruit_scouting_assignments_status_check
       CHECK (status IN ('assigned', 'completed', 'cancelled'))`,
    `DROP TABLE IF EXISTS recruit_scout_accounts`,
  ],
} as const;
