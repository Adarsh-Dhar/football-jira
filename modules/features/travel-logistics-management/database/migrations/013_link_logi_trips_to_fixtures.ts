export const migration = {
  id: "013_link_logi_trips_to_fixtures",
  name: "Link logi_trips to fixtures",
  up: [
    `ALTER TABLE logi_trips
       ADD COLUMN IF NOT EXISTS fixture_id uuid`,
    `CREATE INDEX IF NOT EXISTS logi_trips_fixture_idx
       ON logi_trips (club_id, fixture_id)`,
  ],
  down: [
    `DROP INDEX IF EXISTS logi_trips_fixture_idx`,
    `ALTER TABLE logi_trips
       DROP COLUMN IF EXISTS fixture_id`,
  ],
} as const;
