export const migration = {
  id: "023_scout_observation_source_refs",
  name: "Source references for imported scout observations",
  up: [
    // Imported observations keep their provider identity so repeat
    // imports are idempotent. Manual observations leave both columns
    // NULL and are unaffected by the partial unique index.
    `ALTER TABLE recruit_scout_video_observations
       ADD COLUMN IF NOT EXISTS source text,
       ADD COLUMN IF NOT EXISTS source_ref text`,
    `ALTER TABLE recruit_scout_video_observations
       ADD CONSTRAINT recruit_scout_video_observations_source_pair_check
       CHECK ((source IS NULL) = (source_ref IS NULL))`,
    `CREATE UNIQUE INDEX IF NOT EXISTS recruit_scout_video_observations_source_key
       ON recruit_scout_video_observations
         (club_id, video_id, source, source_ref)
       WHERE source IS NOT NULL`,
  ],
  down: [
    `DROP INDEX IF EXISTS recruit_scout_video_observations_source_key`,
    `ALTER TABLE recruit_scout_video_observations
       DROP CONSTRAINT IF EXISTS recruit_scout_video_observations_source_pair_check`,
    `ALTER TABLE recruit_scout_video_observations
       DROP COLUMN IF EXISTS source_ref,
       DROP COLUMN IF EXISTS source`,
  ],
} as const;
