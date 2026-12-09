export const migration = {
  id: "008_create_fin_fine_fund_ledger",
  name: "Create fin_fine_fund_ledger",
  up: [
    `CREATE TABLE fin_fine_fund_ledger (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      entry_type text NOT NULL,
      amount numeric(14,2) NOT NULL,
      description text,
      fine_ref text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fin_fine_fund_ledger_club_idx ON fin_fine_fund_ledger (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS fin_fine_fund_ledger"],
} as const;
