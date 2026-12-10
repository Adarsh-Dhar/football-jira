export const migration = {
  id: "011_extend_outbox_and_matchday_squads",
  name: "Extend fixt_event_outbox and fixt_matchday_squads",
  up: [
    `ALTER TABLE fixt_event_outbox
       ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending'
         CHECK (status IN ('pending', 'published', 'failed')),
       ADD COLUMN IF NOT EXISTS attempts integer NOT NULL DEFAULT 0,
       ADD COLUMN IF NOT EXISTS next_attempt_at timestamptz NOT NULL DEFAULT now(),
       ADD COLUMN IF NOT EXISTS last_error text`,
    `CREATE INDEX IF NOT EXISTS fixt_event_outbox_pending_idx
       ON fixt_event_outbox (status, next_attempt_at)`,
    `ALTER TABLE fixt_matchday_squads
       ADD COLUMN IF NOT EXISTS approval_status text NOT NULL DEFAULT 'pending'
         CHECK (approval_status IN ('pending', 'approved', 'rejected')),
       ADD COLUMN IF NOT EXISTS reviewed_by uuid,
       ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
       ADD COLUMN IF NOT EXISTS review_notes text`,
    `CREATE INDEX IF NOT EXISTS fixt_matchday_squads_approval_idx
       ON fixt_matchday_squads (club_id, approval_status)`
  ],
  down: [
    `ALTER TABLE fixt_matchday_squads
       DROP COLUMN IF EXISTS approval_status,
       DROP COLUMN IF EXISTS reviewed_by,
       DROP COLUMN IF EXISTS reviewed_at,
       DROP COLUMN IF EXISTS review_notes`,
    `ALTER TABLE fixt_event_outbox
       DROP COLUMN IF EXISTS status,
       DROP COLUMN IF EXISTS attempts,
       DROP COLUMN IF EXISTS next_attempt_at,
       DROP COLUMN IF EXISTS last_error`,
  ],
} as const;
