export const migration = {
  id: "004_create_fin_purchase_requests",
  name: "Create fin_purchase_requests",
  up: [
    `CREATE TABLE fin_purchase_requests (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      amount numeric(14,2) NOT NULL,
      requester_id uuid,
      budget_id uuid,
      status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'approved', 'rejected', 'ordered')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fin_purchase_requests_club_idx ON fin_purchase_requests (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS fin_purchase_requests"],
} as const;
