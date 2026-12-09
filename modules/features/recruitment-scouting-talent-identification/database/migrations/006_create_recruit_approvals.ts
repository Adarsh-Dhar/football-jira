export const migration = {
  id: "006_create_recruit_approvals",
  name: "Create recruit_approvals",
  up: [
    `CREATE TABLE recruit_approvals (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      target_id uuid,
      approver_id uuid,
      decided_at timestamptz,
      status text NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX recruit_approvals_club_idx ON recruit_approvals (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS recruit_approvals"],
} as const;
