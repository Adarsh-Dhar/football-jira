export const migration = {
  id: "011_create_gov_audit_logs",
  name: "Create gov_audit_logs",
  up: [
    `CREATE TABLE gov_audit_logs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), club_id uuid NOT NULL, actor_id uuid, action text NOT NULL, resource_type text NOT NULL, resource_id text, metadata jsonb, created_at timestamptz NOT NULL DEFAULT now())`
  ],
  down: ["DROP TABLE IF EXISTS gov_audit_logs"],
} as const;
