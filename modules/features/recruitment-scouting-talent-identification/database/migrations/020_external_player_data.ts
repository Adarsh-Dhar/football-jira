export const migration = {
  id: "020_external_player_data",
  name: "External player cache, statistics snapshots and target links",
  up: [
    // Cached provider player records. club_id scopes the cache per
    // club; expires_at drives application-level expiry - cached
    // provider data is never treated as permanent ownership.
    `CREATE TABLE recruit_external_player_cache (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      provider text NOT NULL,
      provider_player_id text NOT NULL,
      search_key text,
      normalized jsonb NOT NULL,
      raw jsonb,
      source_attribution text,
      fetched_at timestamptz NOT NULL DEFAULT now(),
      expires_at timestamptz NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT recruit_external_player_cache_key
        UNIQUE (club_id, provider, provider_player_id)
    )`,
    `CREATE INDEX recruit_external_player_cache_lookup_idx
       ON recruit_external_player_cache (club_id, provider, provider_player_id)`,
    `CREATE INDEX recruit_external_player_cache_expiry_idx
       ON recruit_external_player_cache (club_id, expires_at)`,
    `CREATE INDEX recruit_external_player_cache_search_idx
       ON recruit_external_player_cache (club_id, provider, search_key)`,

    // Season/competition statistics snapshots per external player.
    `CREATE TABLE recruit_player_statistics_snapshots (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      provider text NOT NULL,
      provider_player_id text NOT NULL,
      season text,
      competition text,
      team_name text,
      normalized jsonb NOT NULL,
      source_attribution text,
      fetched_at timestamptz NOT NULL DEFAULT now(),
      expires_at timestamptz NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT recruit_player_statistics_snapshots_key
        UNIQUE (club_id, provider, provider_player_id, season, competition)
    )`,
    `CREATE INDEX recruit_player_statistics_lookup_idx
       ON recruit_player_statistics_snapshots
         (club_id, provider, provider_player_id, season)`,
    `CREATE INDEX recruit_player_statistics_expiry_idx
       ON recruit_player_statistics_snapshots (club_id, expires_at)`,

    // Links an imported external player to the recruit target it
    // created, preserving provider identity for idempotent imports.
    `CREATE TABLE recruit_external_player_links (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      provider text NOT NULL,
      provider_player_id text NOT NULL,
      target_id uuid NOT NULL,
      provider_profile_url text,
      created_by uuid,
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT recruit_external_player_links_key
        UNIQUE (club_id, provider, provider_player_id),
      CONSTRAINT recruit_external_player_links_target_fk
        FOREIGN KEY (club_id, target_id)
        REFERENCES recruit_targets (club_id, id) ON DELETE CASCADE
    )`,
    `CREATE INDEX recruit_external_player_links_target_idx
       ON recruit_external_player_links (club_id, target_id)`,
    `CREATE INDEX recruit_external_player_links_provider_idx
       ON recruit_external_player_links (club_id, provider, provider_player_id)`,
  ],
  down: [
    `DROP TABLE IF EXISTS recruit_external_player_links`,
    `DROP TABLE IF EXISTS recruit_player_statistics_snapshots`,
    `DROP TABLE IF EXISTS recruit_external_player_cache`,
  ],
} as const;
