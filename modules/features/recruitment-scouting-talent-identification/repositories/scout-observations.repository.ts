import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ScoutObservationRow {
  id: string;
  club_id: string;
  video_id: string;
  target_id: string | null;
  assignment_id: string | null;
  report_id: string | null;
  author_id: string | null;
  timestamp_ms: number;
  match_period: string | null;
  event_type: string;
  assessment: string;
  notes: string | null;
  tags: string[];
  source: string | null;
  source_ref: string | null;
  created_at: string | Date;
  updated_at: string | Date;
  author_name?: string | null;
  video_title?: string | null;
  target_name?: string | null;
}

export interface ObservationListOptions {
  videoId?: string;
  targetId?: string;
  assignmentId?: string;
  authorId?: string;
  eventType?: string;
  assessment?: string;
  fromMs?: number;
  toMs?: number;
  page: number;
  limit: number;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

export function toScoutObservation(row: ScoutObservationRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    videoId: row.video_id,
    targetId: row.target_id ?? undefined,
    assignmentId: row.assignment_id ?? undefined,
    reportId: row.report_id ?? undefined,
    authorId: row.author_id ?? undefined,
    authorName: row.author_name ?? undefined,
    timestampMs: row.timestamp_ms,
    matchPeriod: row.match_period ?? undefined,
    eventType: row.event_type,
    assessment: row.assessment,
    notes: row.notes ?? undefined,
    tags: row.tags ?? [],
    source: row.source ?? undefined,
    sourceRef: row.source_ref ?? undefined,
    videoTitle: row.video_title ?? undefined,
    targetName: row.target_name ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ScoutObservation = ReturnType<typeof toScoutObservation>;

const OBSERVATION_SELECT = `SELECT o.*,
        s.full_name AS author_name,
        v.title AS video_title,
        t.title AS target_name
       FROM recruit_scout_video_observations o
       LEFT JOIN recruit_scout_accounts sa
         ON sa.club_id = o.club_id AND sa.user_id = o.author_id
       LEFT JOIN hr_staff s
         ON s.club_id = sa.club_id AND s.id = sa.staff_id
       LEFT JOIN recruit_scout_video_assets v
         ON v.club_id = o.club_id AND v.id = o.video_id
       LEFT JOIN recruit_targets t
         ON t.club_id = o.club_id AND t.id = o.target_id`;

export class ScoutObservationsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    videoId: string;
    targetId?: string;
    assignmentId?: string;
    reportId?: string;
    authorId?: string;
    timestampMs: number;
    matchPeriod?: string;
    eventType: string;
    assessment: string;
    notes?: string;
    tags?: string[];
    source?: string;
    sourceRef?: string;
  }): Promise<ScoutObservationRow> {
    const result = await this.db.query<ScoutObservationRow>(
      `INSERT INTO recruit_scout_video_observations
         (club_id, video_id, target_id, assignment_id, report_id,
          author_id, timestamp_ms, match_period, event_type,
          assessment, notes, tags, source, source_ref)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       RETURNING *`,
      [
        input.clubId,
        input.videoId,
        input.targetId ?? null,
        input.assignmentId ?? null,
        input.reportId ?? null,
        input.authorId ?? null,
        input.timestampMs,
        input.matchPeriod ?? null,
        input.eventType,
        input.assessment,
        input.notes ?? null,
        input.tags ?? [],
        input.source ?? null,
        input.sourceRef ?? null,
      ],
    );
    const row = result.rows[0];
    if (!row) throw databaseError("Failed to create observation");
    return row;
  }

  async findById(
    clubId: string,
    observationId: string,
  ): Promise<ScoutObservationRow | null> {
    const result = await this.db.query<ScoutObservationRow>(
      `${OBSERVATION_SELECT}
       WHERE o.club_id = $1 AND o.id = $2`,
      [clubId, observationId],
    );
    return result.rows[0] ?? null;
  }

  /** True when this provider event was already imported for the video. */
  async existsBySource(
    clubId: string,
    videoId: string,
    source: string,
    sourceRef: string,
  ): Promise<boolean> {
    const result = await this.db.query<{ id: string }>(
      `SELECT id FROM recruit_scout_video_observations
       WHERE club_id = $1 AND video_id = $2
         AND source = $3 AND source_ref = $4
       LIMIT 1`,
      [clubId, videoId, source, sourceRef],
    );
    return result.rows.length > 0;
  }

  async list(
    clubId: string,
    options: ObservationListOptions,
  ): Promise<{ rows: ScoutObservationRow[]; total: number }> {
    const conditions = ["o.club_id = $1"];
    const params: unknown[] = [clubId];
    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };
    if (options.videoId) add("o.video_id = ?", options.videoId);
    if (options.targetId) add("o.target_id = ?", options.targetId);
    if (options.assignmentId) add("o.assignment_id = ?", options.assignmentId);
    if (options.authorId) add("o.author_id = ?", options.authorId);
    if (options.eventType) add("o.event_type = ?", options.eventType);
    if (options.assessment) add("o.assessment = ?", options.assessment);
    if (options.fromMs !== undefined) add("o.timestamp_ms >= ?", options.fromMs);
    if (options.toMs !== undefined) add("o.timestamp_ms <= ?", options.toMs);
    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ScoutObservationRow>(
        `${OBSERVATION_SELECT}
         WHERE ${where}
         ORDER BY o.timestamp_ms ASC, o.created_at ASC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count
         FROM recruit_scout_video_observations o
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
    observationId: string,
    fields: {
      videoId?: string;
      targetId?: string | null;
      assignmentId?: string | null;
      reportId?: string | null;
      timestampMs?: number;
      matchPeriod?: string | null;
      eventType?: string;
      assessment?: string;
      notes?: string | null;
      tags?: string[];
    },
  ): Promise<ScoutObservationRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, observationId];
    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };
    const columns: [keyof typeof fields, string][] = [
      ["videoId", "video_id"],
      ["targetId", "target_id"],
      ["assignmentId", "assignment_id"],
      ["reportId", "report_id"],
      ["timestampMs", "timestamp_ms"],
      ["matchPeriod", "match_period"],
      ["eventType", "event_type"],
      ["assessment", "assessment"],
      ["notes", "notes"],
      ["tags", "tags"],
    ];
    for (const [field, column] of columns) {
      if (fields[field] !== undefined) push(column, fields[field]);
    }
    if (sets.length === 0) return this.findById(clubId, observationId);
    push("updated_at", new Date().toISOString());
    const result = await this.db.query<ScoutObservationRow>(
      `UPDATE recruit_scout_video_observations
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  async remove(clubId: string, observationId: string): Promise<boolean> {
    const result = await this.db.query<{ id: string }>(
      `DELETE FROM recruit_scout_video_observations
       WHERE club_id = $1 AND id = $2
       RETURNING id`,
      [clubId, observationId],
    );
    return result.rows.length > 0;
  }
}
