import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ScoutVideoRow {
  id: string;
  club_id: string;
  title: string;
  video_source: string;
  external_url: string;
  provider: string | null;
  provider_file_id: string | null;
  target_id: string | null;
  assignment_id: string | null;
  fixture_ref: string | null;
  opponent: string | null;
  competition: string | null;
  match_date: string | Date | null;
  duration_ms: number | null;
  created_by: string | null;
  created_at: string | Date;
  updated_at: string | Date;
  target_name?: string | null;
}

export interface ScoutVideoClipRow {
  id: string;
  club_id: string;
  video_id: string;
  target_id: string | null;
  start_ms: number;
  end_ms: number;
  title: string;
  event_category: string | null;
  description: string | null;
  created_by: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface VideoListOptions {
  targetId?: string;
  assignmentId?: string;
  fixtureRef?: string;
  provider?: string;
  search?: string;
  page: number;
  limit: number;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

function isoDate(value: string | Date | null | undefined): string | null {
  const text = iso(value);
  return text === null ? null : text.slice(0, 10);
}

function likePattern(value: string): string {
  return `%${value.replace(/[\\%_]/g, "\\$&")}%`;
}

export function toScoutVideo(row: ScoutVideoRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    videoSource: row.video_source,
    externalUrl: row.external_url,
    provider: row.provider ?? undefined,
    providerFileId: row.provider_file_id ?? undefined,
    targetId: row.target_id ?? undefined,
    assignmentId: row.assignment_id ?? undefined,
    fixtureRef: row.fixture_ref ?? undefined,
    opponent: row.opponent ?? undefined,
    competition: row.competition ?? undefined,
    matchDate: isoDate(row.match_date) ?? undefined,
    durationMs: row.duration_ms ?? undefined,
    createdBy: row.created_by ?? undefined,
    targetName: row.target_name ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export function toScoutVideoClip(row: ScoutVideoClipRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    videoId: row.video_id,
    targetId: row.target_id ?? undefined,
    startMs: row.start_ms,
    endMs: row.end_ms,
    durationMs: row.end_ms - row.start_ms,
    title: row.title,
    eventCategory: row.event_category ?? undefined,
    description: row.description ?? undefined,
    createdBy: row.created_by ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ScoutVideo = ReturnType<typeof toScoutVideo>;
export type ScoutVideoClip = ReturnType<typeof toScoutVideoClip>;

const VIDEO_SELECT = `SELECT v.*, t.title AS target_name
       FROM recruit_scout_video_assets v
       LEFT JOIN recruit_targets t
         ON t.club_id = v.club_id AND t.id = v.target_id`;

export class ScoutVideosRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    videoSource: string;
    externalUrl: string;
    provider?: string;
    providerFileId?: string;
    targetId?: string;
    assignmentId?: string;
    fixtureRef?: string;
    opponent?: string;
    competition?: string;
    matchDate?: string;
    durationMs?: number;
    createdBy?: string;
  }): Promise<ScoutVideoRow> {
    const result = await this.db.query<ScoutVideoRow>(
      `INSERT INTO recruit_scout_video_assets
         (club_id, title, video_source, external_url, provider,
          provider_file_id, target_id, assignment_id, fixture_ref,
          opponent, competition, match_date, duration_ms, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.videoSource,
        input.externalUrl,
        input.provider ?? null,
        input.providerFileId ?? null,
        input.targetId ?? null,
        input.assignmentId ?? null,
        input.fixtureRef ?? null,
        input.opponent ?? null,
        input.competition ?? null,
        input.matchDate ?? null,
        input.durationMs ?? null,
        input.createdBy ?? null,
      ],
    );
    const row = result.rows[0];
    if (!row) throw databaseError("Failed to create scout video");
    return row;
  }

  async findById(
    clubId: string,
    videoId: string,
  ): Promise<ScoutVideoRow | null> {
    const result = await this.db.query<ScoutVideoRow>(
      `${VIDEO_SELECT}
       WHERE v.club_id = $1 AND v.id = $2`,
      [clubId, videoId],
    );
    return result.rows[0] ?? null;
  }

  /** First video asset using this exact authorised URL, if present. */
  async findByExternalUrl(
    clubId: string,
    externalUrl: string,
  ): Promise<ScoutVideoRow | null> {
    const result = await this.db.query<ScoutVideoRow>(
      `SELECT * FROM recruit_scout_video_assets
       WHERE club_id = $1 AND external_url = $2
       ORDER BY created_at ASC
       LIMIT 1`,
      [clubId, externalUrl],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: VideoListOptions,
  ): Promise<{ rows: ScoutVideoRow[]; total: number }> {
    const conditions = ["v.club_id = $1"];
    const params: unknown[] = [clubId];
    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };
    if (options.targetId) add("v.target_id = ?", options.targetId);
    if (options.assignmentId) add("v.assignment_id = ?", options.assignmentId);
    if (options.fixtureRef) add("v.fixture_ref = ?", options.fixtureRef);
    if (options.provider) add("v.provider = ?", options.provider);
    if (options.search) {
      params.push(likePattern(options.search));
      const p = params.length;
      conditions.push(
        `(v.title ILIKE $${p} OR v.opponent ILIKE $${p} OR v.competition ILIKE $${p})`,
      );
    }
    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ScoutVideoRow>(
        `${VIDEO_SELECT}
         WHERE ${where}
         ORDER BY v.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM recruit_scout_video_assets v
         WHERE ${where}`,
        params,
      ),
    ]);
    return {
      rows: rowsResult.rows,
      total: Number(countResult.rows[0]?.count ?? 0),
    };
  }

  async update(
    clubId: string,
    videoId: string,
    fields: {
      title?: string;
      videoSource?: string;
      externalUrl?: string;
      provider?: string;
      providerFileId?: string;
      targetId?: string | null;
      assignmentId?: string | null;
      fixtureRef?: string | null;
      opponent?: string | null;
      competition?: string | null;
      matchDate?: string | null;
      durationMs?: number | null;
    },
  ): Promise<ScoutVideoRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, videoId];
    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };
    const columns: [keyof typeof fields, string][] = [
      ["title", "title"],
      ["videoSource", "video_source"],
      ["externalUrl", "external_url"],
      ["provider", "provider"],
      ["providerFileId", "provider_file_id"],
      ["targetId", "target_id"],
      ["assignmentId", "assignment_id"],
      ["fixtureRef", "fixture_ref"],
      ["opponent", "opponent"],
      ["competition", "competition"],
      ["matchDate", "match_date"],
      ["durationMs", "duration_ms"],
    ];
    for (const [field, column] of columns) {
      if (fields[field] !== undefined) push(column, fields[field]);
    }
    if (sets.length === 0) return this.findById(clubId, videoId);
    push("updated_at", new Date().toISOString());
    const result = await this.db.query<ScoutVideoRow>(
      `UPDATE recruit_scout_video_assets
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  async remove(clubId: string, videoId: string): Promise<boolean> {
    const result = await this.db.query<{ id: string }>(
      `DELETE FROM recruit_scout_video_assets
       WHERE club_id = $1 AND id = $2
       RETURNING id`,
      [clubId, videoId],
    );
    return result.rows.length > 0;
  }

  // ---------------------------------------------------------- clips --

  async createClip(input: {
    clubId: string;
    videoId: string;
    targetId?: string;
    startMs: number;
    endMs: number;
    title: string;
    eventCategory?: string;
    description?: string;
    createdBy?: string;
  }): Promise<ScoutVideoClipRow> {
    const result = await this.db.query<ScoutVideoClipRow>(
      `INSERT INTO recruit_scout_video_clips
         (club_id, video_id, target_id, start_ms, end_ms, title,
          event_category, description, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING *`,
      [
        input.clubId,
        input.videoId,
        input.targetId ?? null,
        input.startMs,
        input.endMs,
        input.title,
        input.eventCategory ?? null,
        input.description ?? null,
        input.createdBy ?? null,
      ],
    );
    const row = result.rows[0];
    if (!row) throw databaseError("Failed to create scout video clip");
    return row;
  }

  async findClipById(
    clubId: string,
    clipId: string,
  ): Promise<ScoutVideoClipRow | null> {
    const result = await this.db.query<ScoutVideoClipRow>(
      `SELECT * FROM recruit_scout_video_clips
       WHERE club_id = $1 AND id = $2`,
      [clubId, clipId],
    );
    return result.rows[0] ?? null;
  }

  async listClips(
    clubId: string,
    options: { videoId?: string; targetId?: string; page: number; limit: number },
  ): Promise<{ rows: ScoutVideoClipRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];
    if (options.videoId) {
      params.push(options.videoId);
      conditions.push(`video_id = $${params.length}`);
    }
    if (options.targetId) {
      params.push(options.targetId);
      conditions.push(`target_id = $${params.length}`);
    }
    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;
    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ScoutVideoClipRow>(
        `SELECT * FROM recruit_scout_video_clips
         WHERE ${where}
         ORDER BY start_ms
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM recruit_scout_video_clips
         WHERE ${where}`,
        params,
      ),
    ]);
    return {
      rows: rowsResult.rows,
      total: Number(countResult.rows[0]?.count ?? 0),
    };
  }

  async updateClip(
    clubId: string,
    clipId: string,
    fields: {
      targetId?: string | null;
      startMs?: number;
      endMs?: number;
      title?: string;
      eventCategory?: string | null;
      description?: string | null;
    },
  ): Promise<ScoutVideoClipRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, clipId];
    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };
    if (fields.targetId !== undefined) push("target_id", fields.targetId);
    if (fields.startMs !== undefined) push("start_ms", fields.startMs);
    if (fields.endMs !== undefined) push("end_ms", fields.endMs);
    if (fields.title !== undefined) push("title", fields.title);
    if (fields.eventCategory !== undefined) {
      push("event_category", fields.eventCategory);
    }
    if (fields.description !== undefined) {
      push("description", fields.description);
    }
    if (sets.length === 0) return this.findClipById(clubId, clipId);
    push("updated_at", new Date().toISOString());
    const result = await this.db.query<ScoutVideoClipRow>(
      `UPDATE recruit_scout_video_clips
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  async removeClip(clubId: string, clipId: string): Promise<boolean> {
    const result = await this.db.query<{ id: string }>(
      `DELETE FROM recruit_scout_video_clips
       WHERE club_id = $1 AND id = $2
       RETURNING id`,
      [clubId, clipId],
    );
    return result.rows.length > 0;
  }
}
