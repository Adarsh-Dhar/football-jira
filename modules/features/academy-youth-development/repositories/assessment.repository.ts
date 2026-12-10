import type { SqlClient } from "../database/database.types.ts";
import { databaseError } from "../errors/index.ts";

export interface AssessmentRow {
  id: string;
  club_id: string;
  player_id: string;
  template_id: string | null;
  assessor_id: string;
  assessment_date: string | Date;
  overall_score: string | number | null;
  status: string;
  notes: string | null;
  results: unknown;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface AssessmentTemplateRow {
  id: string;
  club_id: string | null;
  name: string;
  category: string;
  age_group: string | null;
  version: number;
  criteria: unknown;
  scoring_rubric: unknown;
  active: boolean;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface AssessmentListOptions {
  playerId?: string;
  category?: string;
  status?: string;
  from?: string;
  to?: string;
  page: number;
  limit: number;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

function isoDate(value: string | Date | null | undefined): string | null {
  const text = iso(value);
  return text ? text.slice(0, 10) : null;
}

function parseJson(value: unknown): unknown {
  if (typeof value !== "string") {
    return value;
  }
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

export function toAssessment(row: AssessmentRow) {
  const results = parseJson(row.results);
  const resultsObj =
    results && typeof results === "object" && !Array.isArray(results)
      ? (results as Record<string, unknown>)
      : {};

  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    templateId: row.template_id ?? undefined,
    assessorId: row.assessor_id,
    assessmentDate: isoDate(row.assessment_date),
    overallScore:
      row.overall_score === null || row.overall_score === undefined
        ? undefined
        : Number(row.overall_score),
    status: row.status,
    notes: row.notes ?? undefined,
    category: resultsObj.category as string | undefined,
    type: resultsObj.type as string | undefined,
    scores: resultsObj.scores,
    results,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Assessment = ReturnType<typeof toAssessment>;

export function toTemplate(row: AssessmentTemplateRow) {
  return {
    id: row.id,
    clubId: row.club_id ?? undefined,
    name: row.name,
    category: row.category,
    ageGroup: row.age_group ?? undefined,
    version: row.version,
    fields: parseJson(row.criteria),
    scoringRubric: parseJson(row.scoring_rubric),
    active: row.active,
    createdAt: iso(row.created_at),
  };
}

export class AssessmentRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    templateId?: string;
    assessorId: string;
    assessmentDate: string;
    overallScore?: number;
    status: string;
    notes?: string;
    results: unknown;
  }): Promise<AssessmentRow> {
    const result = await this.db.query<AssessmentRow>(
      `INSERT INTO assessments
         (club_id, player_id, template_id, assessor_id,
          assessment_date, overall_score, status, notes, results)
       VALUES ($1, $2, $3, $4, $5::date, $6, $7, $8, $9::jsonb)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.templateId ?? null,
        input.assessorId,
        input.assessmentDate,
        input.overallScore ?? null,
        input.status,
        input.notes ?? null,
        JSON.stringify(input.results ?? {}),
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create assessment");
    }
    return row;
  }

  async findById(
    clubId: string,
    assessmentId: string,
  ): Promise<AssessmentRow | null> {
    const result = await this.db.query<AssessmentRow>(
      `SELECT * FROM assessments
       WHERE club_id = $1 AND id = $2`,
      [clubId, assessmentId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AssessmentListOptions,
  ): Promise<{ rows: AssessmentRow[]; total: number }> {
    const conditions = ["a.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.playerId) {
      add("a.player_id = ?", options.playerId);
    }
    if (options.status) {
      add("a.status = ?", options.status);
    }
    if (options.from) {
      add("a.assessment_date >= ?::date", options.from);
    }
    if (options.to) {
      add("a.assessment_date <= ?::date", options.to);
    }
    if (options.category) {
      params.push(options.category);
      conditions.push(
        `a.results->>'category' = $${params.length}`,
      );
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<AssessmentRow>(
        `SELECT a.* FROM assessments a
         WHERE ${where}
         ORDER BY a.assessment_date DESC, a.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM assessments a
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
    assessmentId: string,
    fields: {
      assessmentDate?: string;
      overallScore?: number | null;
      status?: string;
      notes?: string | null;
      results?: unknown;
    },
  ): Promise<AssessmentRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, assessmentId];

    const push = (column: string, value: unknown, cast = "") => {
      params.push(value);
      sets.push(`${column} = $${params.length}${cast}`);
    };

    if (fields.assessmentDate !== undefined) {
      push("assessment_date", fields.assessmentDate, "::date");
    }
    if (fields.overallScore !== undefined) {
      push("overall_score", fields.overallScore);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }
    if (fields.notes !== undefined) {
      push("notes", fields.notes);
    }
    if (fields.results !== undefined) {
      push("results", JSON.stringify(fields.results), "::jsonb");
    }

    if (sets.length === 0) {
      return this.findById(clubId, assessmentId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<AssessmentRow>(
      `UPDATE assessments
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  async getPlayerHistory(
    clubId: string,
    playerId: string,
  ): Promise<AssessmentRow[]> {
    const result = await this.db.query<AssessmentRow>(
      `SELECT * FROM assessments
       WHERE club_id = $1 AND player_id = $2
       ORDER BY assessment_date DESC, created_at DESC`,
      [clubId, playerId],
    );
    return result.rows;
  }

  async compareByPlayer(
    clubId: string,
    options: {
      category?: string;
      from?: string;
      to?: string;
      page: number;
      limit: number;
    },
  ): Promise<
    {
      player_id: string;
      first_name: string;
      last_name: string;
      assessment_count: string;
      average_score: string | null;
      latest_score: string | null;
      latest_date: string | Date | null;
    }[]
  > {
    const conditions = ["a.club_id = $1", "a.overall_score IS NOT NULL"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.category) {
      params.push(options.category);
      conditions.push(
        `a.results->>'category' = $${params.length}`,
      );
    }
    if (options.from) {
      add("a.assessment_date >= ?::date", options.from);
    }
    if (options.to) {
      add("a.assessment_date <= ?::date", options.to);
    }

    const offset = (options.page - 1) * options.limit;

    const result = await this.db.query<{
      player_id: string;
      first_name: string;
      last_name: string;
      assessment_count: string;
      average_score: string | null;
      latest_score: string | null;
      latest_date: string | Date | null;
    }>(
      `SELECT a.player_id, p.first_name, p.last_name,
              COUNT(*)::text AS assessment_count,
              AVG(a.overall_score)::text AS average_score,
              (ARRAY_AGG(a.overall_score ORDER BY a.assessment_date DESC))[1]::text AS latest_score,
              MAX(a.assessment_date) AS latest_date
       FROM assessments a
       JOIN academy_players p
         ON p.id = a.player_id AND p.club_id = a.club_id
       WHERE ${conditions.join(" AND ")}
       GROUP BY a.player_id, p.first_name, p.last_name
       ORDER BY AVG(a.overall_score) DESC NULLS LAST
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, options.limit, offset],
    );
    return result.rows;
  }

  async nextTemplateVersion(
    clubId: string,
    name: string,
  ): Promise<number> {
    const result = await this.db.query<{ next_version: string }>(
      `SELECT COALESCE(MAX(version), 0) + 1 AS next_version
       FROM assessment_templates
       WHERE club_id = $1 AND name = $2`,
      [clubId, name],
    );
    return Number(result.rows[0]?.next_version ?? 1);
  }

  async createTemplate(input: {
    clubId: string;
    name: string;
    category: string;
    fields?: unknown;
    ageGroup?: string;
    version?: number;
  }): Promise<AssessmentTemplateRow> {
    const result = await this.db.query<AssessmentTemplateRow>(
      `INSERT INTO assessment_templates
         (club_id, name, category, age_group, criteria, version)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6)
       RETURNING *`,
      [
        input.clubId,
        input.name,
        input.category,
        input.ageGroup ?? null,
        JSON.stringify(input.fields ?? []),
        input.version ?? 1,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create assessment template");
    }
    return row;
  }

  async findTemplate(
    clubId: string,
    templateId: string,
  ): Promise<AssessmentTemplateRow | null> {
    const result = await this.db.query<AssessmentTemplateRow>(
      `SELECT * FROM assessment_templates
       WHERE (club_id = $1 OR club_id IS NULL) AND id = $2
         AND active`,
      [clubId, templateId],
    );
    return result.rows[0] ?? null;
  }

  async listTemplates(
    clubId: string,
    category?: string,
  ): Promise<AssessmentTemplateRow[]> {
    const conditions = [
      "(club_id = $1 OR club_id IS NULL)",
      "active = true",
    ];
    const params: unknown[] = [clubId];

    if (category) {
      params.push(category);
      conditions.push(`category = $${params.length}`);
    }

    const result = await this.db.query<AssessmentTemplateRow>(
      `SELECT * FROM assessment_templates
       WHERE ${conditions.join(" AND ")}
       ORDER BY category, name, version DESC`,
      params,
    );
    return result.rows;
  }
}
