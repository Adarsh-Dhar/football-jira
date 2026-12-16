export const migration = {
  id: "015_create_perf_metric_tables",
  name: "Create perf_athlete_mappings and perf_metric_observations",
  up: [
    // Normalized GPS/sports-science measurements. One row per
    // (player, session, metric) observation imported from an
    // external provider.
    `CREATE TABLE perf_metric_observations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      import_id uuid,
      player_id uuid NOT NULL,
      metric_key text NOT NULL,
      metric_value double precision NOT NULL,
      metric_unit text,
      session_date date NOT NULL,
      external_session_id text,
      external_athlete_id text,
      source text,
      created_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX perf_metric_observations_club_idx
       ON perf_metric_observations (club_id, player_id, session_date)`,
    `CREATE INDEX perf_metric_observations_metric_idx
       ON perf_metric_observations (club_id, metric_key, session_date)`,
    // Maps external provider athlete ids onto real club players so
    // imports can be matched without manual re-entry every time.
    `CREATE TABLE perf_athlete_mappings (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      external_athlete_id text NOT NULL,
      player_id uuid NOT NULL,
      source text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (club_id, external_athlete_id)
    )`,
    // Import batches record how many rows were received, imported
    // and skipped so the UI can show real import status.
    `ALTER TABLE perf_gps_imports
       ADD COLUMN IF NOT EXISTS rows_total integer NOT NULL DEFAULT 0`,
    `ALTER TABLE perf_gps_imports
       ADD COLUMN IF NOT EXISTS rows_imported integer NOT NULL DEFAULT 0`,
    `ALTER TABLE perf_gps_imports
       ADD COLUMN IF NOT EXISTS rows_skipped integer NOT NULL DEFAULT 0`,
    `ALTER TABLE perf_gps_imports
       ADD COLUMN IF NOT EXISTS import_errors jsonb`,
  ],
  down: [
    `ALTER TABLE perf_gps_imports
       DROP COLUMN IF EXISTS import_errors`,
    `ALTER TABLE perf_gps_imports
       DROP COLUMN IF EXISTS rows_skipped`,
    `ALTER TABLE perf_gps_imports
       DROP COLUMN IF EXISTS rows_imported`,
    `ALTER TABLE perf_gps_imports
       DROP COLUMN IF EXISTS rows_total`,
    `DROP TABLE IF EXISTS perf_athlete_mappings`,
    `DROP TABLE IF EXISTS perf_metric_observations`,
  ],
} as const;
