export const migration = {
  id: "013_extend_outbox_and_reference_data",
  name: "Extend medp_event_outbox and create medp_reference_data",
  up: [
    `ALTER TABLE medp_event_outbox
       ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending'
         CHECK (status IN ('pending', 'published', 'failed')),
       ADD COLUMN IF NOT EXISTS attempts integer NOT NULL DEFAULT 0,
       ADD COLUMN IF NOT EXISTS next_attempt_at timestamptz NOT NULL DEFAULT now(),
       ADD COLUMN IF NOT EXISTS last_error text`,
    `CREATE INDEX IF NOT EXISTS medp_event_outbox_pending_idx
       ON medp_event_outbox (status, next_attempt_at)`,
    `CREATE TABLE IF NOT EXISTS medp_reference_data (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid,
      domain text NOT NULL,
      key text NOT NULL,
      label text NOT NULL,
      sort_order integer NOT NULL DEFAULT 0,
      active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (club_id, domain, key)
    )`,
    `CREATE INDEX IF NOT EXISTS medp_reference_data_domain_idx
       ON medp_reference_data (domain, active)`,
  ],
  down: [
    `DROP TABLE IF EXISTS medp_reference_data`,
    `ALTER TABLE medp_event_outbox
       DROP COLUMN IF EXISTS status,
       DROP COLUMN IF EXISTS attempts,
       DROP COLUMN IF EXISTS next_attempt_at,
       DROP COLUMN IF EXISTS last_error`,
  ],
} as const;
