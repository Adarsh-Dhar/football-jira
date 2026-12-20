export const migration = {
  id: "016_recruitment_target_metrics",
  name: "Allow GPS metric observations and athlete mappings to target recruitment targets",
  up: [
    // SCOUT DESK v27: imported external athletes may map to a
    // recruitment target (not yet a squad player). Exactly one
    // subject - squad player XOR recruitment target - must be set
    // per mapping/observation. Existing player_id rows are
    // preserved; player_id becomes nullable to permit target-only
    // rows.
    `ALTER TABLE perf_athlete_mappings
       ADD COLUMN IF NOT EXISTS target_id uuid`,
    `ALTER TABLE perf_athlete_mappings
       ALTER COLUMN player_id DROP NOT NULL`,
    `ALTER TABLE perf_athlete_mappings
       ADD CONSTRAINT perf_athlete_mappings_subject_check
       CHECK ((player_id IS NOT NULL) <> (target_id IS NOT NULL))`,
    `CREATE INDEX IF NOT EXISTS perf_athlete_mappings_target_idx
       ON perf_athlete_mappings (club_id, target_id)`,

    `ALTER TABLE perf_metric_observations
       ADD COLUMN IF NOT EXISTS target_id uuid`,
    `ALTER TABLE perf_metric_observations
       ALTER COLUMN player_id DROP NOT NULL`,
    `ALTER TABLE perf_metric_observations
       ADD CONSTRAINT perf_metric_observations_subject_check
       CHECK ((player_id IS NOT NULL) <> (target_id IS NOT NULL))`,
    `CREATE INDEX IF NOT EXISTS perf_metric_observations_target_idx
       ON perf_metric_observations (club_id, target_id, session_date)`,
  ],
  down: [
    `DROP INDEX IF EXISTS perf_metric_observations_target_idx`,
    `ALTER TABLE perf_metric_observations
       DROP CONSTRAINT IF EXISTS perf_metric_observations_subject_check`,
    `ALTER TABLE perf_metric_observations
       DROP COLUMN IF EXISTS target_id`,
    `DROP INDEX IF EXISTS perf_athlete_mappings_target_idx`,
    `ALTER TABLE perf_athlete_mappings
       DROP CONSTRAINT IF EXISTS perf_athlete_mappings_subject_check`,
    `ALTER TABLE perf_athlete_mappings
       DROP COLUMN IF EXISTS target_id`,
    // player_id NOT NULL is not restored: rows may legitimately be
    // target-only after this migration ran.
  ],
} as const;
