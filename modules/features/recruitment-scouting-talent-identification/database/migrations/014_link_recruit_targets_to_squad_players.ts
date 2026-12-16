export const migration = {
  id: "014_link_recruit_targets_to_squad_players",
  name: "Link signed recruit targets to squad players",
  up: [
    // A signed recruitment target can be converted into a real
    // squad player; this column records that link so Player 360 can
    // surface the recruitment history. The composite FK matches the
    // (club_id, id) unique key on squad_players added in squad
    // migration 012, keeping references club-scoped.
    `ALTER TABLE recruit_targets
       ADD COLUMN IF NOT EXISTS squad_player_id uuid`,
    `ALTER TABLE recruit_targets
       ADD CONSTRAINT recruit_targets_squad_player_fk
       FOREIGN KEY (club_id, squad_player_id)
       REFERENCES squad_players (club_id, id)`,
    // One squad player can only ever be linked to one recruit
    // target; NULLs (unlinked targets) are excluded.
    `CREATE UNIQUE INDEX IF NOT EXISTS recruit_targets_squad_player_key
       ON recruit_targets (club_id, squad_player_id)
       WHERE squad_player_id IS NOT NULL`,
    `CREATE INDEX IF NOT EXISTS recruit_targets_squad_player_idx
       ON recruit_targets (club_id, squad_player_id)`,
  ],
  down: [
    `DROP INDEX IF EXISTS recruit_targets_squad_player_idx`,
    `DROP INDEX IF EXISTS recruit_targets_squad_player_key`,
    `ALTER TABLE recruit_targets
       DROP CONSTRAINT IF EXISTS recruit_targets_squad_player_fk`,
    `ALTER TABLE recruit_targets
       DROP COLUMN IF EXISTS squad_player_id`,
  ],
} as const;
