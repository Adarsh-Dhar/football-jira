export const migration = {
  id: "012_reference_unique_constraints",
  name: "Composite unique keys on fixture and competition owners",
  up: [
    `ALTER TABLE fixt_fixtures
       ADD CONSTRAINT fixt_fixtures_club_id_id_key
       UNIQUE (club_id, id)`,
    `ALTER TABLE fixt_competitions
       ADD CONSTRAINT fixt_competitions_club_id_id_key
       UNIQUE (club_id, id)`,
  ],
  down: [
    `ALTER TABLE fixt_fixtures
       DROP CONSTRAINT IF EXISTS fixt_fixtures_club_id_id_key`,
    `ALTER TABLE fixt_competitions
       DROP CONSTRAINT IF EXISTS fixt_competitions_club_id_id_key`,
  ],
} as const;
