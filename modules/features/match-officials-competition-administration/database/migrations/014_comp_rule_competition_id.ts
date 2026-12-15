export const migration = {
  id: "014_comp_rule_competition_id",
  name: "Link competition rules to fixt_competitions by id",
  up: [
    // Rules were keyed only by the competition display name, which
    // is ambiguous and breaks when a competition is renamed. The
    // eligibility engine resolves rules by competition id first
    // and falls back to the name for legacy rows.
    `ALTER TABLE comp_competition_rules
       ADD COLUMN IF NOT EXISTS competition_id uuid`,
    `CREATE INDEX IF NOT EXISTS comp_competition_rules_competition_idx
       ON comp_competition_rules (club_id, competition_id)
       WHERE competition_id IS NOT NULL`,
  ],
  down: [
    `DROP INDEX IF EXISTS comp_competition_rules_competition_idx`,
    `ALTER TABLE comp_competition_rules
       DROP COLUMN IF EXISTS competition_id`,
  ],
} as const;
