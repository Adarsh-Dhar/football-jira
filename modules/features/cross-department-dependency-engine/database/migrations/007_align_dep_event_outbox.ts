export const migration = {
  id: "007_align_dep_event_outbox",
  name: "Align dep_event_outbox with the transactional outbox contract",
  up: [
    `ALTER TABLE dep_event_outbox
       ADD COLUMN IF NOT EXISTS event_name text,
       ADD COLUMN IF NOT EXISTS aggregate_type text,
       ADD COLUMN IF NOT EXISTS aggregate_id text,
       ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending',
       ADD COLUMN IF NOT EXISTS attempts integer NOT NULL DEFAULT 0,
       ADD COLUMN IF NOT EXISTS next_attempt_at timestamptz NOT NULL DEFAULT now(),
       ADD COLUMN IF NOT EXISTS last_error text`,
    `UPDATE dep_event_outbox
       SET event_name = COALESCE(event_name, event_type),
           aggregate_type = COALESCE(aggregate_type, 'unknown'),
           aggregate_id = COALESCE(aggregate_id, id::text)`,
    `ALTER TABLE dep_event_outbox
       ALTER COLUMN event_name SET NOT NULL,
       ALTER COLUMN aggregate_type SET NOT NULL,
       ALTER COLUMN aggregate_id SET NOT NULL`,
    `ALTER TABLE dep_event_outbox
       ADD CONSTRAINT dep_event_outbox_status_check
       CHECK (status IN ('pending', 'published', 'failed'))`,
    `CREATE INDEX IF NOT EXISTS dep_event_outbox_pending_idx
       ON dep_event_outbox (next_attempt_at)
       WHERE status = 'pending'`,
    `CREATE INDEX IF NOT EXISTS dep_event_outbox_aggregate_idx
       ON dep_event_outbox (aggregate_type, aggregate_id)`,
  ],
  down: [
    `ALTER TABLE dep_event_outbox
       DROP CONSTRAINT IF EXISTS dep_event_outbox_status_check,
       DROP COLUMN IF EXISTS event_name,
       DROP COLUMN IF EXISTS aggregate_type,
       DROP COLUMN IF EXISTS aggregate_id,
       DROP COLUMN IF EXISTS status,
       DROP COLUMN IF EXISTS attempts,
       DROP COLUMN IF EXISTS next_attempt_at,
       DROP COLUMN IF EXISTS last_error`,
  ],
} as const;
