export const migration = {
  id: "018_add_budget_line_to_fin_expenditures",
  name: "Link fin_expenditures to fin_budget_lines",
  up: [
    // Optional budget-line allocation so per-line actual spend can
    // be computed. Existing rows stay NULL (unallocated).
    `ALTER TABLE fin_expenditures
       ADD COLUMN budget_line_id uuid
       REFERENCES fin_budget_lines(id)
       ON DELETE RESTRICT`,
    `CREATE INDEX fin_expenditures_budget_line_idx
       ON fin_expenditures (club_id, budget_line_id)`,
  ],
  down: [
    `DROP INDEX IF EXISTS fin_expenditures_budget_line_idx`,
    `ALTER TABLE fin_expenditures DROP COLUMN IF EXISTS budget_line_id`,
  ],
} as const;
