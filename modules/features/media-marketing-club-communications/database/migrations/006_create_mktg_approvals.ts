export const migration = {
  id: "006_create_mktg_approvals",
  name: "Create mktg_approvals",
  up: [
    `CREATE TABLE mktg_approvals (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      content_id uuid,
      approver_id uuid,
      status text NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX mktg_approvals_club_idx ON mktg_approvals (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS mktg_approvals"],
} as const;
