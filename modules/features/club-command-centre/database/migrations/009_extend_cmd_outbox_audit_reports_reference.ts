export const migration = {
  id: "009_extend_cmd_outbox_audit_reports_reference",
  name: "Extend cmd_event_outbox, cmd_audit_logs, cmd_reports and add cmd_reference_data",
  up: [
    // Bring cmd_event_outbox in line with the transactional-outbox
    // contract used by the academy relay: event identity columns,
    // delivery status, attempt tracking and scheduled retries.
    `ALTER TABLE cmd_event_outbox
       ADD COLUMN IF NOT EXISTS event_name text,
       ADD COLUMN IF NOT EXISTS aggregate_type text,
       ADD COLUMN IF NOT EXISTS aggregate_id text,
       ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending',
       ADD COLUMN IF NOT EXISTS attempts integer NOT NULL DEFAULT 0,
       ADD COLUMN IF NOT EXISTS next_attempt_at timestamptz NOT NULL DEFAULT now(),
       ADD COLUMN IF NOT EXISTS last_error text`,
    `UPDATE cmd_event_outbox
       SET event_name = event_type,
           aggregate_type = split_part(event_type, '.', 1),
           aggregate_id = id::text
       WHERE event_name IS NULL`,
    `ALTER TABLE cmd_event_outbox
       ALTER COLUMN event_name SET NOT NULL,
       ALTER COLUMN aggregate_type SET NOT NULL,
       ALTER COLUMN aggregate_id SET NOT NULL,
       ADD CONSTRAINT cmd_event_outbox_status_check
         CHECK (status IN ('pending', 'published', 'failed'))`,
    `CREATE INDEX IF NOT EXISTS cmd_event_outbox_pending_idx
      ON cmd_event_outbox (next_attempt_at)
      WHERE status = 'pending'`,
    `CREATE INDEX IF NOT EXISTS cmd_event_outbox_aggregate_idx
      ON cmd_event_outbox (aggregate_type, aggregate_id)`,

    // Align cmd_audit_logs with the shared AuditRecord shape used
    // by middleware/audit-access.ts and the event audit handler.
    `ALTER TABLE cmd_audit_logs
       ADD COLUMN IF NOT EXISTS actor_type text NOT NULL DEFAULT 'user',
       ADD COLUMN IF NOT EXISTS outcome text NOT NULL DEFAULT 'success',
       ADD COLUMN IF NOT EXISTS request_id text,
       ADD COLUMN IF NOT EXISTS ip_address text,
       ADD COLUMN IF NOT EXISTS user_agent text`,
    `ALTER TABLE cmd_audit_logs
       ALTER COLUMN metadata SET DEFAULT '{}'::jsonb`,
    `CREATE INDEX IF NOT EXISTS cmd_audit_logs_club_time_idx
      ON cmd_audit_logs (club_id, created_at DESC)`,
    `CREATE INDEX IF NOT EXISTS cmd_audit_logs_resource_idx
      ON cmd_audit_logs (resource_type, resource_id)`,

    // Generated report payloads and failure detail.
    `ALTER TABLE cmd_reports
       ADD COLUMN IF NOT EXISTS result jsonb,
       ADD COLUMN IF NOT EXISTS generated_at timestamptz,
       ADD COLUMN IF NOT EXISTS error text`,

    // Global reference data for widget types, report types,
    // severity levels, KPI periods and audience roles - mirrors
    // academy_reference_data so seeds and services share one
    // lookup mechanism.
    `CREATE TABLE IF NOT EXISTS cmd_reference_data (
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
    `CREATE UNIQUE INDEX IF NOT EXISTS cmd_reference_data_unique
      ON cmd_reference_data (domain, key)
      WHERE club_id IS NULL`,
    `CREATE UNIQUE INDEX IF NOT EXISTS cmd_reference_data_club_unique
      ON cmd_reference_data (club_id, domain, key)
      WHERE club_id IS NOT NULL`,
    `CREATE INDEX IF NOT EXISTS cmd_reference_data_domain_idx
      ON cmd_reference_data (domain, active, sort_order)`,
  ],
  down: [
    "DROP TABLE IF EXISTS cmd_reference_data",
    `ALTER TABLE cmd_reports
       DROP COLUMN IF EXISTS result,
       DROP COLUMN IF EXISTS generated_at,
       DROP COLUMN IF EXISTS error`,
    `ALTER TABLE cmd_audit_logs
       DROP COLUMN IF EXISTS actor_type,
       DROP COLUMN IF EXISTS outcome,
       DROP COLUMN IF EXISTS request_id,
       DROP COLUMN IF EXISTS ip_address,
       DROP COLUMN IF EXISTS user_agent`,
    `ALTER TABLE cmd_event_outbox
       DROP CONSTRAINT IF EXISTS cmd_event_outbox_status_check`,
    `DROP INDEX IF EXISTS cmd_event_outbox_aggregate_idx`,
    `DROP INDEX IF EXISTS cmd_event_outbox_pending_idx`,
    `ALTER TABLE cmd_event_outbox
       DROP COLUMN IF EXISTS last_error,
       DROP COLUMN IF EXISTS next_attempt_at,
       DROP COLUMN IF EXISTS attempts,
       DROP COLUMN IF EXISTS status,
       DROP COLUMN IF EXISTS aggregate_id,
       DROP COLUMN IF EXISTS aggregate_type,
       DROP COLUMN IF EXISTS event_name`,
  ],
} as const;
