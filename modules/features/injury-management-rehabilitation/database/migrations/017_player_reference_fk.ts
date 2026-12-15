export const migration = {
  id: "017_player_reference_fk",
  name: "Foreign key from injuries to squad_players",
  up: [
    // An injury must reference a real first-team player in the same
    // club. RESTRICT keeps historical medical records intact: players
    // are archived, never hard-deleted.
    `ALTER TABLE injury_injuries
       ADD CONSTRAINT injury_injuries_player_fk
       FOREIGN KEY (club_id, player_id)
       REFERENCES squad_players (club_id, id)
       ON DELETE RESTRICT`,
  ],
  down: [
    `ALTER TABLE injury_injuries
       DROP CONSTRAINT IF EXISTS injury_injuries_player_fk`,
  ],
} as const;
