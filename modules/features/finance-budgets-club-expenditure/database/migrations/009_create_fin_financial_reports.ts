export const migration = {
  id: "009_create_fin_financial_reports",
  name: "Create fin_financial_reports",
  up: [
    `CREATE TABLE fin_financial_reports (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      period_start date,
      period_end date,
      parameters jsonb,
      status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'generated')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fin_financial_reports_club_idx ON fin_financial_reports (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS fin_financial_reports"],
} as const;
