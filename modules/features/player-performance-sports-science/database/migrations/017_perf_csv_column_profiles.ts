export const migration = {
  id: "017_perf_csv_column_profiles",
  name: "Club-scoped CSV column-mapping profiles for GPS imports",
  up: [
    // SCOUT DESK v27: administrators map their provider's exported
    // headers onto canonical internal fields once per source, so
    // real Catapult/STATSports-style exports do not need undocumented
    // column names hardcoded in the importer.
    `CREATE TABLE perf_csv_column_profiles (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      source text NOT NULL,
      format text NOT NULL DEFAULT 'long'
        CHECK (format IN ('long', 'wide')),
      -- Map of canonical field -> provider column header (raw,
      -- un-normalized). Canonical fields: externalAthleteId,
      -- externalSessionId, sessionDate, metricKey, metricValue,
      -- metricUnit, plus any canonical metric key for wide files.
      column_mapping jsonb NOT NULL DEFAULT '{}',
      is_active boolean NOT NULL DEFAULT true,
      created_by uuid,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (club_id, source, name)
    )`,
    `CREATE INDEX perf_csv_column_profiles_lookup_idx
       ON perf_csv_column_profiles (club_id, source, is_active)`,
  ],
  down: [`DROP TABLE IF EXISTS perf_csv_column_profiles`],
} as const;
