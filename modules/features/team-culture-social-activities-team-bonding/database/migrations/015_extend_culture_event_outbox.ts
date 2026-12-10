export const migration = {
  id: "015_extend_culture_event_outbox",
  name: "Extend culture_event_outbox for relay semantics",
  up: [
    `ALTER TABLE culture_event_outbox
       ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending'
         CHECK (status IN ('pending', 'published', 'failed')),
       ADD COLUMN IF NOT EXISTS attempts integer NOT NULL DEFAULT 0,
       ADD COLUMN IF NOT EXISTS next_attempt_at timestamptz NOT NULL DEFAULT now(),
       ADD COLUMN IF NOT EXISTS last_error text`,
    `CREATE INDEX IF NOT EXISTS culture_event_outbox_pending_idx
       ON culture_event_outbox (status, next_attempt_at)`,
  ],
  down: [
    `ALTER TABLE culture_event_outbox
       DROP COLUMN IF EXISTS status,
       DROP COLUMN IF EXISTS attempts,
       DROP COLUMN IF EXISTS next_attempt_at,
       DROP COLUMN IF EXISTS last_error`,
  ],
} as const;
