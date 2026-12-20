export const migration = {
  id: "022_scout_video_library",
  name: "Scouting video assets, timestamped observations and clips",
  up: [
    // Authorised external video LINKS plus scouting metadata. SCOUT
    // DESK does not host or transcode video; rows point at provider
    // URLs (e.g. Google Drive) that the club is permitted to view.
    `CREATE TABLE recruit_scout_video_assets (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      video_source text NOT NULL DEFAULT 'external_link'
        CHECK (video_source IN ('external_link', 'provider_embed', 'upload_reference')),
      external_url text NOT NULL,
      provider text,
      provider_file_id text,
      target_id uuid,
      assignment_id uuid,
      fixture_ref text,
      opponent text,
      competition text,
      match_date date,
      duration_ms integer CHECK (duration_ms IS NULL OR duration_ms > 0),
      created_by uuid,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT recruit_scout_video_assets_club_id_id_key
        UNIQUE (club_id, id)
    )`,
    `CREATE INDEX recruit_scout_video_assets_club_idx
       ON recruit_scout_video_assets (club_id, created_at DESC)`,
    `CREATE INDEX recruit_scout_video_assets_target_idx
       ON recruit_scout_video_assets (club_id, target_id)`,
    `ALTER TABLE recruit_scout_video_assets
       ADD CONSTRAINT recruit_scout_video_assets_target_fk
       FOREIGN KEY (club_id, target_id)
       REFERENCES recruit_targets (club_id, id) ON DELETE SET NULL`,

    // Timestamped scout observations against a video. author_id is
    // stamped server-side; clients can never choose it.
    `CREATE TABLE recruit_scout_video_observations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      video_id uuid NOT NULL,
      target_id uuid,
      assignment_id uuid,
      report_id uuid,
      author_id uuid,
      timestamp_ms integer NOT NULL CHECK (timestamp_ms >= 0),
      match_period text,
      event_type text NOT NULL,
      assessment text NOT NULL DEFAULT 'neutral'
        CHECK (assessment IN ('positive', 'neutral', 'negative')),
      notes text,
      tags text[] NOT NULL DEFAULT '{}',
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT recruit_scout_video_observations_video_fk
        FOREIGN KEY (club_id, video_id)
        REFERENCES recruit_scout_video_assets (club_id, id) ON DELETE CASCADE
    )`,
    `CREATE INDEX recruit_scout_video_observations_video_idx
       ON recruit_scout_video_observations (club_id, video_id, timestamp_ms)`,
    `CREATE INDEX recruit_scout_video_observations_target_idx
       ON recruit_scout_video_observations (club_id, target_id, timestamp_ms)`,
    `CREATE INDEX recruit_scout_video_observations_author_idx
       ON recruit_scout_video_observations (club_id, author_id)`,
    `ALTER TABLE recruit_scout_video_observations
       ADD CONSTRAINT recruit_scout_video_observations_target_fk
       FOREIGN KEY (club_id, target_id)
       REFERENCES recruit_targets (club_id, id) ON DELETE SET NULL`,

    // Named clip ranges inside a video asset.
    `CREATE TABLE recruit_scout_video_clips (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      video_id uuid NOT NULL,
      target_id uuid,
      start_ms integer NOT NULL CHECK (start_ms >= 0),
      end_ms integer NOT NULL CHECK (end_ms > start_ms),
      title text NOT NULL,
      event_category text,
      description text,
      created_by uuid,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT recruit_scout_video_clips_video_fk
        FOREIGN KEY (club_id, video_id)
        REFERENCES recruit_scout_video_assets (club_id, id) ON DELETE CASCADE,
      CONSTRAINT recruit_scout_video_clips_target_fk
        FOREIGN KEY (club_id, target_id)
        REFERENCES recruit_targets (club_id, id) ON DELETE SET NULL
    )`,
    `CREATE INDEX recruit_scout_video_clips_video_idx
       ON recruit_scout_video_clips (club_id, video_id)`,
    `CREATE INDEX recruit_scout_video_clips_target_idx
       ON recruit_scout_video_clips (club_id, target_id)`,
  ],
  down: [
    `DROP TABLE IF EXISTS recruit_scout_video_clips`,
    `DROP TABLE IF EXISTS recruit_scout_video_observations`,
    `DROP TABLE IF EXISTS recruit_scout_video_assets`,
  ],
} as const;
