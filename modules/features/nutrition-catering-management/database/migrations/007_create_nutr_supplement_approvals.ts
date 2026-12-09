export const migration = {
  id: "007_create_nutr_supplement_approvals",
  name: "Create nutr_supplement_approvals",
  up: [
    `CREATE TABLE nutr_supplement_approvals (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      product text NOT NULL,
      reason text,
      status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'approved', 'rejected')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX nutr_supplement_approvals_club_idx ON nutr_supplement_approvals (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS nutr_supplement_approvals"],
} as const;
