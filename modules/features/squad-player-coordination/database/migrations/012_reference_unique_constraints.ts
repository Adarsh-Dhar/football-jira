export const migration = {
  id: "012_reference_unique_constraints",
  name: "Composite unique key on squad_players for cross-module references",
  up: [
    // Dependent modules reference players by (club_id, player_id).
    // The composite unique key lets them declare real foreign keys.
    `ALTER TABLE squad_players
       ADD CONSTRAINT squad_players_club_id_id_key
       UNIQUE (club_id, id)`,
  ],
  down: [
    `ALTER TABLE squad_players
       DROP CONSTRAINT IF EXISTS squad_players_club_id_id_key`,
  ],
} as const;
