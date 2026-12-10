export const migration = {
  id: "013_extend_rules_and_restrictions",
  name: "Extend elig_threshold_rules status and elig_internal_restrictions approval",
  up: [
    // Threshold rules gain a terminal 'rejected' review outcome.
    `ALTER TABLE elig_threshold_rules
       DROP CONSTRAINT IF EXISTS elig_threshold_rules_status_check`,
    `ALTER TABLE elig_threshold_rules
       ADD CONSTRAINT elig_threshold_rules_status_check
       CHECK (status IN ('draft', 'active', 'superseded', 'rejected'))`,
    // Internal restrictions are club-imposed and require an
    // approval step separate from the official suspension flow.
    `ALTER TABLE elig_internal_restrictions
       ADD COLUMN IF NOT EXISTS approval_status text NOT NULL DEFAULT 'pending'
         CHECK (approval_status IN ('pending', 'approved', 'rejected')),
       ADD COLUMN IF NOT EXISTS reviewed_by uuid,
       ADD COLUMN IF NOT EXISTS reviewed_at timestamptz`,
    `CREATE INDEX IF NOT EXISTS elig_internal_restrictions_approval_idx
       ON elig_internal_restrictions (club_id, approval_status)`,
  ],
  down: [
    `ALTER TABLE elig_internal_restrictions
       DROP COLUMN IF EXISTS approval_status,
       DROP COLUMN IF EXISTS reviewed_by,
       DROP COLUMN IF EXISTS reviewed_at`,
    `ALTER TABLE elig_threshold_rules
       DROP CONSTRAINT IF EXISTS elig_threshold_rules_status_check`,
    `ALTER TABLE elig_threshold_rules
       ADD CONSTRAINT elig_threshold_rules_status_check
       CHECK (status IN ('draft', 'active', 'superseded'))`,
  ],
} as const;
