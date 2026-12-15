export const migration = {
  id: "016_create_fixt_matchweek_signoffs",
  name: "Create matchweek departmental sign-offs",
  up: [
    `CREATE TABLE IF NOT EXISTS fixt_matchweek_signoffs (
       id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
       club_id uuid NOT NULL,
       matchweek_id uuid NOT NULL,
       department text NOT NULL
         CHECK (department IN ('medical', 'tactical', 'travel', 'security', 'operations')),
       status text NOT NULL DEFAULT 'pending'
         CHECK (status IN ('pending', 'signed', 'declined')),
       notes text,
       decided_by uuid,
       decided_at timestamptz,
       created_at timestamptz NOT NULL DEFAULT now(),
       updated_at timestamptz NOT NULL DEFAULT now()
     )`,
    // One sign-off row per department per matchweek; the upsert
    // path relies on this constraint.
    `CREATE UNIQUE INDEX IF NOT EXISTS fixt_matchweek_signoffs_key
       ON fixt_matchweek_signoffs (club_id, matchweek_id, department)`,
    `CREATE INDEX IF NOT EXISTS fixt_matchweek_signoffs_matchweek
       ON fixt_matchweek_signoffs (club_id, matchweek_id)`,
  ],
  down: [
    `DROP TABLE IF EXISTS fixt_matchweek_signoffs`,
  ],
} as const;
