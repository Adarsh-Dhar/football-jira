// Shared operations phase 2: approvals engine plus the columns the
// task/calendar/notification/document services need for assignment,
// lifecycle, delivery tracking and versioning.
//
//   shared_approvals - the single club-wide approval engine.
//     Financial, transfer, contract and disciplinary workflows
//     request approvals here instead of each module inventing its
//     own sign-off table. (source_module, source_ref) points back
//     at the domain record being approved.
//
//   shared_tasks - no new columns: depends_on, assignee_user_id and
//     completed_at already exist; lifecycle rules live in the
//     service layer.
//
//   shared_calendar_events - recurrence support for recurring
//     club events (simple RRULE subset: DAILY/WEEKLY + interval).
//
//   shared_notifications - delivery tracking (channel + delivered
//     timestamp) so escalation logic can tell "sent" from "read".
//
//   shared_documents - version chains: a new upload of the same
//     logical document links via parent_document_id and bumps
//     version, so history is preserved instead of overwritten.
//
// All tables carry club_id and are covered by the generic
// club_isolation RLS pass.

const RLS_TABLES = ["shared_approvals", "shared_notification_preferences"] as const;

export const migration = {
  id: "016_shared_operations_extensions",
  name: "Shared approvals engine and operations lifecycle columns",
  up: [
    `CREATE TABLE shared_approvals (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      description text,
      status text NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
      requested_by_user_id uuid,
      decided_by_user_id uuid,
      decided_at timestamptz,
      decision_notes text,
      payload jsonb,
      source_module text,
      source_ref text,
      expires_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX shared_approvals_club_idx
       ON shared_approvals (club_id, status, created_at)`,
    `CREATE INDEX shared_approvals_source_idx
       ON shared_approvals (club_id, source_module, source_ref)`,

    `ALTER TABLE shared_calendar_events
       ADD COLUMN IF NOT EXISTS recurrence_rule text`,

    `ALTER TABLE shared_notifications
       ADD COLUMN IF NOT EXISTS channel text NOT NULL DEFAULT 'in_app',
       ADD COLUMN IF NOT EXISTS delivered_at timestamptz`,
    `CREATE INDEX IF NOT EXISTS shared_notifications_delivery_idx
       ON shared_notifications (club_id, delivered_at)
       WHERE read_at IS NULL`,

    `ALTER TABLE shared_documents
       ADD COLUMN IF NOT EXISTS version integer NOT NULL DEFAULT 1,
       ADD COLUMN IF NOT EXISTS parent_document_id uuid`,
    `CREATE INDEX IF NOT EXISTS shared_documents_parent_idx
       ON shared_documents (club_id, parent_document_id)`,

    // Per-user notification preferences: which types/channels a
    // user wants. Absence of a row means defaults (in_app on).
    `CREATE TABLE shared_notification_preferences (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      user_id uuid NOT NULL,
      type text NOT NULL,
      channel text NOT NULL DEFAULT 'in_app',
      enabled boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (club_id, user_id, type, channel)
    )`,
    `CREATE INDEX shared_notification_preferences_user_idx
       ON shared_notification_preferences (club_id, user_id)`,
  ],
  down: [
    `ALTER TABLE shared_documents
       DROP COLUMN IF EXISTS version,
       DROP COLUMN IF EXISTS parent_document_id`,
    `DROP INDEX IF EXISTS shared_notifications_delivery_idx`,
    `ALTER TABLE shared_notifications
       DROP COLUMN IF EXISTS channel,
       DROP COLUMN IF EXISTS delivered_at`,
    `ALTER TABLE shared_calendar_events
       DROP COLUMN IF EXISTS recurrence_rule`,
    ...RLS_TABLES.map((t) => `DROP TABLE IF EXISTS ${t}`).reverse(),
  ],
} as const;
