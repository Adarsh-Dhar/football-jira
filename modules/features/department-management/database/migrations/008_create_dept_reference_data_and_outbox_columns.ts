export const migration = {
  id: "008_create_dept_reference_data_and_outbox_columns",
  name: "Create dept_reference_data and extend dept_event_outbox",
  up: [
    `CREATE TABLE dept_reference_data (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid,
      domain text NOT NULL,
      key text NOT NULL,
      label text NOT NULL,
      sort_order integer NOT NULL DEFAULT 0,
      attributes jsonb NOT NULL DEFAULT '{}'::jsonb,
      active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE UNIQUE INDEX dept_reference_data_unique
      ON dept_reference_data (domain, key)
      WHERE club_id IS NULL`,
    `CREATE UNIQUE INDEX dept_reference_data_club_unique
      ON dept_reference_data (club_id, domain, key)
      WHERE club_id IS NOT NULL`,
    `CREATE INDEX dept_reference_data_domain_idx
      ON dept_reference_data (domain, active, sort_order)`,
    // Relay columns matching the academy outbox contract so
    // claimPending/markDispatched/markFailed work unchanged.
    `ALTER TABLE dept_event_outbox
       ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending'
         CHECK (status IN ('pending', 'published', 'failed')),
       ADD COLUMN IF NOT EXISTS attempts integer NOT NULL DEFAULT 0,
       ADD COLUMN IF NOT EXISTS last_error text,
       ADD COLUMN IF NOT EXISTS next_attempt_at timestamptz
         NOT NULL DEFAULT now()`,
    `CREATE INDEX dept_event_outbox_pending_idx
      ON dept_event_outbox (next_attempt_at)
      WHERE status = 'pending'`,
  ],
  down: [
    `DROP INDEX IF EXISTS dept_event_outbox_pending_idx`,
    `ALTER TABLE dept_event_outbox
       DROP COLUMN IF EXISTS next_attempt_at,
       DROP COLUMN IF EXISTS last_error,
       DROP COLUMN IF EXISTS attempts,
       DROP COLUMN IF EXISTS status`,
    `DROP TABLE IF EXISTS dept_reference_data`,
  ],
} as const;
