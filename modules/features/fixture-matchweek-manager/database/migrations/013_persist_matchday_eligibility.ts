export const migration = {
  id: "013_persist_matchday_eligibility",
  name: "Persist the eligibility evaluation with each matchday squad row",
  up: [
    // Every selection attempt stores the full evaluation result
    // (blockers, warnings, unchecked sources, fixture date) so the
    // decision can be audited and explained later.
    `ALTER TABLE fixt_matchday_squads
       ADD COLUMN IF NOT EXISTS eligibility_snapshot jsonb`,
  ],
  down: [
    `ALTER TABLE fixt_matchday_squads
       DROP COLUMN IF EXISTS eligibility_snapshot`,
  ],
} as const;
