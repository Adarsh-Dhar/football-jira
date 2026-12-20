import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ExternalPlayerCacheRow {
  id: string;
  club_id: string;
  provider: string;
  provider_player_id: string;
  search_key: string | null;
  normalized: Record<string, unknown>;
  raw: Record<string, unknown> | null;
  source_attribution: string | null;
  fetched_at: string | Date;
  expires_at: string | Date;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface PlayerStatisticsSnapshotRow {
  id: string;
  club_id: string;
  provider: string;
  provider_player_id: string;
  season: string | null;
  competition: string | null;
  team_name: string | null;
  normalized: Record<string, unknown>;
  source_attribution: string | null;
  fetched_at: string | Date;
  expires_at: string | Date;
  created_at: string | Date;
}

export interface ExternalPlayerLinkRow {
  id: string;
  club_id: string;
  provider: string;
  provider_player_id: string;
  target_id: string;
  provider_profile_url: string | null;
  created_by: string | null;
  created_at: string | Date;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

export function toExternalPlayerCache(row: ExternalPlayerCacheRow) {
  return {
    ...row.normalized,
    provider: row.provider,
    providerPlayerId: row.provider_player_id,
    fetchedAt: iso(row.fetched_at),
    expiresAt: iso(row.expires_at),
    cached: true,
  };
}

export function toStatisticsSnapshot(row: PlayerStatisticsSnapshotRow) {
  return {
    ...row.normalized,
    provider: row.provider,
    providerPlayerId: row.provider_player_id,
    season: row.season ?? undefined,
    competition: row.competition ?? undefined,
    teamName: row.team_name ?? undefined,
    sourceAttribution: row.source_attribution ?? undefined,
    fetchedAt: iso(row.fetched_at),
    expiresAt: iso(row.expires_at),
  };
}

export function toExternalPlayerLink(row: ExternalPlayerLinkRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    provider: row.provider,
    providerPlayerId: row.provider_player_id,
    targetId: row.target_id,
    providerProfileUrl: row.provider_profile_url ?? undefined,
    createdBy: row.created_by ?? undefined,
    createdAt: iso(row.created_at),
  };
}

export type ExternalPlayerLink = ReturnType<typeof toExternalPlayerLink>;

export class ExternalPlayerDataRepository {
  constructor(private readonly db: SqlClient) {}

  // ------------------------------------------------------ cache --

  async findCachedPlayer(
    clubId: string,
    provider: string,
    providerPlayerId: string,
  ): Promise<ExternalPlayerCacheRow | null> {
    const result = await this.db.query<ExternalPlayerCacheRow>(
      `SELECT * FROM recruit_external_player_cache
       WHERE club_id = $1 AND provider = $2 AND provider_player_id = $3
         AND expires_at > now()`,
      [clubId, provider, providerPlayerId],
    );
    return result.rows[0] ?? null;
  }

  async upsertCachedPlayer(input: {
    clubId: string;
    provider: string;
    providerPlayerId: string;
    searchKey?: string;
    normalized: Record<string, unknown>;
    raw?: Record<string, unknown>;
    sourceAttribution?: string;
    expiresAt: Date;
  }): Promise<ExternalPlayerCacheRow> {
    const result = await this.db.query<ExternalPlayerCacheRow>(
      `INSERT INTO recruit_external_player_cache
         (club_id, provider, provider_player_id, search_key,
          normalized, raw, source_attribution, expires_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (club_id, provider, provider_player_id)
       DO UPDATE SET
         search_key = EXCLUDED.search_key,
         normalized = EXCLUDED.normalized,
         raw = EXCLUDED.raw,
         source_attribution = EXCLUDED.source_attribution,
         fetched_at = now(),
         expires_at = EXCLUDED.expires_at,
         updated_at = now()
       RETURNING *`,
      [
        input.clubId,
        input.provider,
        input.providerPlayerId,
        input.searchKey ?? null,
        JSON.stringify(input.normalized),
        input.raw ? JSON.stringify(input.raw) : null,
        input.sourceAttribution ?? null,
        input.expiresAt.toISOString(),
      ],
    );
    const row = result.rows[0];
    if (!row) throw databaseError("Failed to cache external player");
    return row;
  }

  async deleteExpiredCache(clubId: string): Promise<number> {
    const result = await this.db.query<{ id: string }>(
      `DELETE FROM recruit_external_player_cache
       WHERE club_id = $1 AND expires_at <= now()
       RETURNING id`,
      [clubId],
    );
    return result.rows.length;
  }

  // ---------------------------------------------------- stats --

  async findStatisticsSnapshot(
    clubId: string,
    provider: string,
    providerPlayerId: string,
    season?: string,
    competition?: string,
  ): Promise<PlayerStatisticsSnapshotRow[]> {
    const conditions = [
      "club_id = $1",
      "provider = $2",
      "provider_player_id = $3",
      "expires_at > now()",
    ];
    const params: unknown[] = [clubId, provider, providerPlayerId];
    if (season !== undefined) {
      params.push(season);
      conditions.push(`season IS NOT DISTINCT FROM $${params.length}`);
    }
    if (competition !== undefined) {
      params.push(competition);
      conditions.push(`competition IS NOT DISTINCT FROM $${params.length}`);
    }
    const result = await this.db.query<PlayerStatisticsSnapshotRow>(
      `SELECT * FROM recruit_player_statistics_snapshots
       WHERE ${conditions.join(" AND ")}
       ORDER BY season DESC NULLS LAST, competition`,
      params,
    );
    return result.rows;
  }

  async upsertStatisticsSnapshot(input: {
    clubId: string;
    provider: string;
    providerPlayerId: string;
    season?: string;
    competition?: string;
    teamName?: string;
    normalized: Record<string, unknown>;
    sourceAttribution?: string;
    expiresAt: Date;
  }): Promise<PlayerStatisticsSnapshotRow> {
    const result = await this.db.query<PlayerStatisticsSnapshotRow>(
      `INSERT INTO recruit_player_statistics_snapshots
         (club_id, provider, provider_player_id, season, competition,
          team_name, normalized, source_attribution, expires_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (club_id, provider, provider_player_id, season, competition)
       DO UPDATE SET
         team_name = EXCLUDED.team_name,
         normalized = EXCLUDED.normalized,
         source_attribution = EXCLUDED.source_attribution,
         fetched_at = now(),
         expires_at = EXCLUDED.expires_at
       RETURNING *`,
      [
        input.clubId,
        input.provider,
        input.providerPlayerId,
        input.season ?? null,
        input.competition ?? null,
        input.teamName ?? null,
        JSON.stringify(input.normalized),
        input.sourceAttribution ?? null,
        input.expiresAt.toISOString(),
      ],
    );
    const row = result.rows[0];
    if (!row) throw databaseError("Failed to store statistics snapshot");
    return row;
  }

  // ----------------------------------------------------- links --

  async findLink(
    clubId: string,
    provider: string,
    providerPlayerId: string,
  ): Promise<ExternalPlayerLinkRow | null> {
    const result = await this.db.query<ExternalPlayerLinkRow>(
      `SELECT * FROM recruit_external_player_links
       WHERE club_id = $1 AND provider = $2 AND provider_player_id = $3`,
      [clubId, provider, providerPlayerId],
    );
    return result.rows[0] ?? null;
  }

  async findLinkByTarget(
    clubId: string,
    targetId: string,
  ): Promise<ExternalPlayerLinkRow | null> {
    const result = await this.db.query<ExternalPlayerLinkRow>(
      `SELECT * FROM recruit_external_player_links
       WHERE club_id = $1 AND target_id = $2
       ORDER BY created_at DESC
       LIMIT 1`,
      [clubId, targetId],
    );
    return result.rows[0] ?? null;
  }

  async createLink(input: {
    clubId: string;
    provider: string;
    providerPlayerId: string;
    targetId: string;
    providerProfileUrl?: string;
    createdBy?: string;
  }): Promise<ExternalPlayerLinkRow> {
    const result = await this.db.query<ExternalPlayerLinkRow>(
      `INSERT INTO recruit_external_player_links
         (club_id, provider, provider_player_id, target_id,
          provider_profile_url, created_by)
       VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (club_id, provider, provider_player_id)
       DO UPDATE SET provider_profile_url = EXCLUDED.provider_profile_url
       RETURNING *`,
      [
        input.clubId,
        input.provider,
        input.providerPlayerId,
        input.targetId,
        input.providerProfileUrl ?? null,
        input.createdBy ?? null,
      ],
    );
    const row = result.rows[0];
    if (!row) throw databaseError("Failed to link external player");
    return row;
  }
}
