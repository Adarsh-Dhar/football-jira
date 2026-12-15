export const migration = {
  id: "013_persist_selection_eligibility",
  name: "Persist the eligibility evaluation with each selection",
  up: [
    // Every selection attempt stores the full evaluation result
    // (blockers, warnings, unchecked sources, fixture date) so the
    // decision can be audited and explained later.
    `ALTER TABLE squad_selections
       ADD COLUMN IF NOT EXISTS eligibility_snapshot jsonb`,
  ],
  down: [
    `ALTER TABLE squad_selections
       DROP COLUMN IF EXISTS eligibility_snapshot`,
  ],
} as const;
