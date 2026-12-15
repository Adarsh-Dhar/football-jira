export const migration = {
  id: "014_ctr_eligibility_history_fields",
  name: "Effective-dated fields for eligibility current-record resolution",
  up: [
    // The eligibility engine must decide which registration is
    // CURRENT for a player+competition and which permit is current
    // per type/jurisdiction. updated_at alone cannot establish
    // legal history, so records carry explicit effective dates and
    // registrations can point at the competition id directly.
    `ALTER TABLE ctr_registrations
       ADD COLUMN IF NOT EXISTS competition_id uuid,
       ADD COLUMN IF NOT EXISTS effective_from date`,
    `ALTER TABLE ctr_work_permits
       ADD COLUMN IF NOT EXISTS jurisdiction text,
       ADD COLUMN IF NOT EXISTS effective_from date`,
    `CREATE INDEX IF NOT EXISTS ctr_registrations_player_comp_idx
       ON ctr_registrations (club_id, player_id, competition_id)`,
    `CREATE INDEX IF NOT EXISTS ctr_work_permits_player_idx
       ON ctr_work_permits (club_id, player_id, permit_type)`,
  ],
  down: [
    `DROP INDEX IF EXISTS ctr_work_permits_player_idx`,
    `DROP INDEX IF EXISTS ctr_registrations_player_comp_idx`,
    `ALTER TABLE ctr_work_permits
       DROP COLUMN IF EXISTS jurisdiction,
       DROP COLUMN IF EXISTS effective_from`,
    `ALTER TABLE ctr_registrations
       DROP COLUMN IF EXISTS competition_id,
       DROP COLUMN IF EXISTS effective_from`,
  ],
} as const;
