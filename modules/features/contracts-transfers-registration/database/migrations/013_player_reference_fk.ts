export const migration = {
  id: "013_player_reference_fk",
  name: "Foreign key from contracts to squad_players",
  up: [
    `ALTER TABLE ctr_contracts
       ADD CONSTRAINT ctr_contracts_player_fk
       FOREIGN KEY (club_id, player_id)
       REFERENCES squad_players (club_id, id)
       ON DELETE RESTRICT`,
  ],
  down: [
    `ALTER TABLE ctr_contracts
       DROP CONSTRAINT IF EXISTS ctr_contracts_player_fk`,
  ],
} as const;
