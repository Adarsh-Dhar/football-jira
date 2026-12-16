export const migration = {
  id: "015_add_fin_report_data",
  name: "Add generated report payload and timestamp to fin_financial_reports",
  up: [
    // report_data stores the computed financial position produced by
    // POST /financial-reports/:id/generate; generated_at records when
    // the snapshot was produced.
    `ALTER TABLE fin_financial_reports
       ADD COLUMN IF NOT EXISTS report_data jsonb,
       ADD COLUMN IF NOT EXISTS generated_at timestamptz`,
  ],
  down: [
    `ALTER TABLE fin_financial_reports
       DROP COLUMN IF EXISTS report_data,
       DROP COLUMN IF EXISTS generated_at`,
  ],
} as const;
