export const migration = {
  id: "012_create_ethics_audit_actions",
  name: "Create ethics_audit_actions",
  up: [
    `CREATE TABLE ethics_audit_actions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      audit_id uuid NOT NULL,
      title text NOT NULL,
      owner_id uuid,
      due_on date,
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'done')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ethics_audit_actions_club_idx ON ethics_audit_actions (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ethics_audit_actions"],
} as const;
