import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ScoutingReportsRow {
  id: string;
  club_id: string;
  title: string;
  target_id: string | null;
  author_id: string | null;
  assignment_id: string | null;
  technical: string | null;
  tactical: string | null;
  summary: string | null;
  first_touch: number | null;
  passing: number | null;
  dribbling: number | null;
  finishing: number | null;
  tactical_understanding: number | null;
  physical: number | null;
  mental: number | null;
  positional_suitability: number | null;
  potential: number | null;
  strengths: string | null;
  weaknesses: string | null;
  match_evidence: string | null;
  recommendation: string | null;
  recommendation_note?: string | null;
  confidence: string | null;
  status: string;
  submitted_at: string | Date | null;
  created_at: string | Date;
  updated_at: string | Date;
  target_name?: string | null;
  player_name?: string | null;
}

export interface ScoutingReportsListOptions {
  status?: string;
  targetId?: string;
  assignmentId?: string;
  /**
   * Row-level visibility decided by the service:
   * - undefined: every report in the club (internal callers/tests)
   * - { userId, canManage: false }: only the caller's own reports
   * - { userId, canManage: true }: all submitted reports plus the
   *   caller's own drafts
   */
  viewer?: { userId?: string | null; canManage: boolean };
  page: number;
  limit: number;
}

const RATING_FIELDS = [
  "first_touch",
  "passing",
  "dribbling",
  "finishing",
  "tactical_understanding",
  "physical",
  "mental",
  "positional_suitability",
  "potential",
] as const;

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

function rating(row: ScoutingReportsRow, key: string): number | undefined {
  const value = (row as unknown as Record<string, unknown>)[key];
  return value === null || value === undefined ? undefined : Number(value);
}

export function toScoutingReports(row: ScoutingReportsRow) {
  const ratings: Record<string, number | undefined> = {};
  for (const key of RATING_FIELDS) {
    const camel = key.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
    ratings[camel] = rating(row, key);
  }
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    targetId: row.target_id ?? undefined,
    authorId: row.author_id ?? undefined,
    assignmentId: row.assignment_id ?? undefined,
    technical: row.technical ?? undefined,
    tactical: row.tactical ?? undefined,
    summary: row.summary ?? undefined,
    ...ratings,
    strengths: row.strengths ?? undefined,
    weaknesses: row.weaknesses ?? undefined,
    matchEvidence: row.match_evidence ?? undefined,
    recommendation: row.recommendation ?? undefined,
    recommendationNote: row.recommendation_note ?? undefined,
    confidence: row.confidence ?? undefined,
    targetName: row.target_name ?? undefined,
    playerName: row.player_name ?? row.target_name ?? undefined,
    status: row.status,
    submittedAt: iso(row.submitted_at),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ScoutingReports = ReturnType<typeof toScoutingReports>;

const SELECT_JOIN = `SELECT r.*, t.title AS target_name, p.full_name AS player_name
       FROM recruit_scouting_reports r
       LEFT JOIN recruit_targets t
             ON t.club_id = r.club_id AND t.id = r.target_id
       LEFT JOIN squad_players p
             ON p.club_id = t.club_id AND p.id = t.squad_player_id`;

export class ScoutingReportsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    targetId?: string;
    authorId?: string;
    assignmentId?: string;
    technical?: string;
    tactical?: string;
    summary?: string;
    firstTouch?: number;
    passing?: number;
    dribbling?: number;
    finishing?: number;
    tacticalUnderstanding?: number;
    physical?: number;
    mental?: number;
    positionalSuitability?: number;
    potential?: number;
    strengths?: string;
    weaknesses?: string;
    matchEvidence?: string;
    recommendation?: string;
    confidence?: string;
  }): Promise<ScoutingReportsRow> {
    const result = await this.db.query<ScoutingReportsRow>(
      `INSERT INTO recruit_scouting_reports
         (club_id, title, target_id, author_id, assignment_id,
          technical, tactical, summary,
          first_touch, passing, dribbling, finishing, tactical_understanding,
          physical, mental, positional_suitability, potential,
          strengths, weaknesses, match_evidence, recommendation, confidence)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.targetId,
        input.authorId,
        input.assignmentId,
        input.technical,
        input.tactical,
        input.summary,
        input.firstTouch,
        input.passing,
        input.dribbling,
        input.finishing,
        input.tacticalUnderstanding,
        input.physical,
        input.mental,
        input.positionalSuitability,
        input.potential,
        input.strengths,
        input.weaknesses,
        input.matchEvidence,
        input.recommendation,
        input.confidence,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create scouting-reports record");
    }
    return row;
  }

  async findById(
    clubId: string,
    scouting_reportsId: string,
  ): Promise<ScoutingReportsRow | null> {
    const result = await this.db.query<ScoutingReportsRow>(
      `${SELECT_JOIN}
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, scouting_reportsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ScoutingReportsListOptions,
  ): Promise<{ rows: ScoutingReportsRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];
    if (options.status !== undefined) {
      conditions.push(`r.status = $${params.length + 1}`);
      params.push(options.status);
    }
    if (options.targetId !== undefined) {
      conditions.push(`r.target_id = $${params.length + 1}`);
      params.push(options.targetId);
    }
    if (options.assignmentId !== undefined) {
      conditions.push(`r.assignment_id = $${params.length + 1}`);
      params.push(options.assignmentId);
    }
    if (options.viewer !== undefined) {
      const userId = options.viewer.userId ?? "";
      if (options.viewer.canManage) {
        // Reviewers see every submitted report plus their own drafts.
        conditions.push(
          `(r.status = 'submitted' OR r.author_id = $${params.length + 1})`,
        );
        params.push(userId);
      } else {
        conditions.push(`r.author_id = $${params.length + 1}`);
        params.push(userId);
      }
    }
    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ScoutingReportsRow>(
        `${SELECT_JOIN}
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM recruit_scouting_reports r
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
    scouting_reportsId: string,
    fields: {
      title?: string;
      targetId?: string;
      authorId?: string;
      assignmentId?: string;
      technical?: string;
      tactical?: string;
      summary?: string;
      firstTouch?: number;
      passing?: number;
      dribbling?: number;
      finishing?: number;
      tacticalUnderstanding?: number;
      physical?: number;
      mental?: number;
      positionalSuitability?: number;
      potential?: number;
      strengths?: string;
      weaknesses?: string;
      matchEvidence?: string;
      recommendation?: string;
      confidence?: string;
      status?: string;
      submittedAt?: string | null;
    },
  ): Promise<ScoutingReportsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, scouting_reportsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    const columns: [keyof typeof fields, string][] = [
      ["title", "title"],
      ["targetId", "target_id"],
      ["authorId", "author_id"],
      ["assignmentId", "assignment_id"],
      ["technical", "technical"],
      ["tactical", "tactical"],
      ["summary", "summary"],
      ["firstTouch", "first_touch"],
      ["passing", "passing"],
      ["dribbling", "dribbling"],
      ["finishing", "finishing"],
      ["tacticalUnderstanding", "tactical_understanding"],
      ["physical", "physical"],
      ["mental", "mental"],
      ["positionalSuitability", "positional_suitability"],
      ["potential", "potential"],
      ["strengths", "strengths"],
      ["weaknesses", "weaknesses"],
      ["matchEvidence", "match_evidence"],
      ["recommendation", "recommendation"],
      ["confidence", "confidence"],
      ["status", "status"],
      ["submittedAt", "submitted_at"],
    ];

    for (const [field, column] of columns) {
      if (fields[field] !== undefined) {
        push(column, fields[field]);
      }
    }

    if (sets.length === 0) {
      return this.findById(clubId, scouting_reportsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ScoutingReportsRow>(
      `UPDATE recruit_scouting_reports
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
