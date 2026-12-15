export const migration = {
  id: "014_player_reference_fk",
  name: "Foreign key from suspensions to squad_players",
  up: [
    `ALTER TABLE elig_suspensions
       ADD CONSTRAINT elig_suspensions_player_fk
       FOREIGN KEY (club_id, player_id)
       REFERENCES squad_players (club_id, id)
       ON DELETE RESTRICT`,
  ],
  down: [
    `ALTER TABLE elig_suspensions
       DROP CONSTRAINT IF EXISTS elig_suspensions_player_fk`,
  ],
} as const;
