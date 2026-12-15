// Shared cross-department operational tables.
//
// Every department used to invent its own task list, calendar,
// notification inbox and document register. These tables are the
// single home for club-wide operational records; modules keep
// their domain tables and reference shared rows through
// (source_module, source_ref) instead of duplicating them.
//
// Row-level security is applied by the generic club_isolation pass
// (every table here has a NOT NULL club_id).

const RLS_TABLES = [
  "shared_tasks",
  "shared_calendar_events",
  "shared_notifications",
  "shared_documents",
  "shared_audit_events",
  "shared_event_dead_letters",
] as const;

export const migration = {
  id: "010_shared_operations",
  name: "Shared task, calendar, notification, document and audit tables",
  up: [
    `CREATE TABLE shared_tasks (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      description text,
      status text NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'in_progress', 'blocked', 'completed', 'cancelled')),
      priority text NOT NULL DEFAULT 'normal'
        CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
      assignee_user_id uuid,
      created_by_user_id uuid,
      due_on date,
      depends_on uuid[] NOT NULL DEFAULT '{}',
      source_module text,
      source_ref text,
      completed_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX shared_tasks_club_idx ON shared_tasks (club_id, status)`,
    `CREATE INDEX shared_tasks_assignee_idx
       ON shared_tasks (club_id, assignee_user_id, status)`,

    `CREATE TABLE shared_calendar_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      event_type text NOT NULL,
      starts_at timestamptz NOT NULL,
      ends_at timestamptz,
      all_day boolean NOT NULL DEFAULT false,
      location text,
      source_module text,
      source_ref text,
      status text NOT NULL DEFAULT 'scheduled'
        CHECK (status IN ('scheduled', 'completed', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX shared_calendar_events_club_idx
       ON shared_calendar_events (club_id, starts_at)`,

    `CREATE TABLE shared_notifications (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      recipient_user_id uuid,
      type text NOT NULL,
      title text NOT NULL,
      body text,
      link text,
      read_at timestamptz,
      source_module text,
      source_ref text,
      created_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX shared_notifications_club_idx
       ON shared_notifications (club_id, recipient_user_id, created_at)`,

    `CREATE TABLE shared_documents (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      category text,
      storage_key text NOT NULL,
      content_type text,
      size_bytes bigint,
      classification text NOT NULL DEFAULT 'internal'
        CHECK (classification IN ('public', 'internal', 'confidential', 'restricted')),
      uploaded_by_user_id uuid,
      metadata jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX shared_documents_club_idx
       ON shared_documents (club_id, category)`,

    `CREATE TABLE shared_audit_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      actor_user_id uuid,
      action text NOT NULL,
      resource_type text NOT NULL,
      resource_id text,
      metadata jsonb,
      correlation_id text,
      created_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX shared_audit_events_club_idx
       ON shared_audit_events (club_id, created_at)`,
    `CREATE INDEX shared_audit_events_resource_idx
       ON shared_audit_events (club_id, resource_type, resource_id)`,

    // Events that exhausted their retry policy land here instead of
    // disappearing: ops can inspect, replay or dismiss them.
    `CREATE TABLE shared_event_dead_letters (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid,
      consumer text NOT NULL,
      event_id text NOT NULL,
      event_name text,
      payload jsonb,
      attempts integer NOT NULL DEFAULT 0,
      last_error text,
      dead_lettered_at timestamptz NOT NULL DEFAULT now(),
      resolved_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX shared_event_dead_letters_club_idx
       ON shared_event_dead_letters (club_id, resolved_at)`,
  ],
  down: RLS_TABLES.map((t) => `DROP TABLE IF EXISTS ${t}`).reverse(),
} as const;
