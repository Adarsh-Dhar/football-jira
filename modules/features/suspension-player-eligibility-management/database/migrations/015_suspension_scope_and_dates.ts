export const migration = {
  id: "015_suspension_scope_and_dates",
  name: "Competition scope and effective dates for suspensions",
  up: [
    // A suspension is competition-scoped by default: `competition`
    // remains the display name, `competition_id` is the authoritative
    // link to fixt_competitions.id (legacy rows keep NULL and match
    // by name). Cross-competition bans are expressed by the
    // reserved competition values 'all' / '*' / 'club' / 'global'.
    // starts_on/ends_on bound the period the ban is in force so the
    // eligibility engine can decide applicability against the
    // FIXTURE date rather than "today".
    `ALTER TABLE elig_suspensions
       ADD COLUMN IF NOT EXISTS competition_id uuid,
       ADD COLUMN IF NOT EXISTS starts_on date,
       ADD COLUMN IF NOT EXISTS ends_on date`,
    `CREATE INDEX IF NOT EXISTS elig_suspensions_player_status_idx
       ON elig_suspensions (club_id, player_id, status)`,
  ],
  down: [
    `DROP INDEX IF EXISTS elig_suspensions_player_status_idx`,
    `ALTER TABLE elig_suspensions
       DROP COLUMN IF EXISTS competition_id,
       DROP COLUMN IF EXISTS starts_on,
       DROP COLUMN IF EXISTS ends_on`,
  ],
} as const;
