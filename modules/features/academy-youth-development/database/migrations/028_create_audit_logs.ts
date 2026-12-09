export const migration = {
  id: "028_create_audit_logs",
  name: "Create audit_logs",
  up: [
    `CREATE TABLE audit_logs (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid,
      actor_id uuid,
      actor_type text NOT NULL DEFAULT 'user',
      action text NOT NULL,
      resource_type text NOT NULL,
      resource_id text,
      outcome text NOT NULL DEFAULT 'success',
      request_id text,
      ip_address text,
      user_agent text,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX audit_logs_club_time_idx
      ON audit_logs (club_id, created_at DESC)`,
    `CREATE INDEX audit_logs_resource_idx
      ON audit_logs (resource_type, resource_id)`,
    `CREATE INDEX audit_logs_actor_idx
      ON audit_logs (actor_id, created_at DESC)`,
    `CREATE INDEX audit_logs_action_idx
      ON audit_logs (action, created_at DESC)`,
  ],
  down: [
    "DROP TABLE IF EXISTS audit_logs",
  ],
} as const;
