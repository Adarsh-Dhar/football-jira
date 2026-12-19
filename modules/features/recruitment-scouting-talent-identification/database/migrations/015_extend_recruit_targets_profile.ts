export const migration = {
  id: "015_extend_recruit_targets_profile",
  name: "Extend recruit_targets with scouting profile fields",
  up: [
    // SCOUT DESK player profile. recruit_targets stays the single
    // player database; every column is nullable so existing rows and
    // the existing create/update payloads keep working unchanged.
    `ALTER TABLE recruit_targets
       ADD COLUMN IF NOT EXISTS date_of_birth date,
       ADD COLUMN IF NOT EXISTS nationality text,
       ADD COLUMN IF NOT EXISTS preferred_foot text,
       ADD COLUMN IF NOT EXISTS height_cm integer,
       ADD COLUMN IF NOT EXISTS current_league text,
       ADD COLUMN IF NOT EXISTS profile_url text`,
    `ALTER TABLE recruit_targets
       ADD CONSTRAINT recruit_targets_preferred_foot_check
       CHECK (preferred_foot IS NULL OR preferred_foot IN ('left', 'right', 'both'))`,
    `ALTER TABLE recruit_targets
       ADD CONSTRAINT recruit_targets_height_cm_check
       CHECK (height_cm IS NULL OR (height_cm BETWEEN 100 AND 250))`,
    `CREATE INDEX IF NOT EXISTS recruit_targets_position_idx
       ON recruit_targets (club_id, position)`,
  ],
  down: [
    `DROP INDEX IF EXISTS recruit_targets_position_idx`,
    `ALTER TABLE recruit_targets
       DROP CONSTRAINT IF EXISTS recruit_targets_height_cm_check`,
    `ALTER TABLE recruit_targets
       DROP CONSTRAINT IF EXISTS recruit_targets_preferred_foot_check`,
    `ALTER TABLE recruit_targets
       DROP COLUMN IF EXISTS profile_url,
       DROP COLUMN IF EXISTS current_league,
       DROP COLUMN IF EXISTS height_cm,
       DROP COLUMN IF EXISTS preferred_foot,
       DROP COLUMN IF EXISTS nationality,
       DROP COLUMN IF EXISTS date_of_birth`,
  ],
} as const;
