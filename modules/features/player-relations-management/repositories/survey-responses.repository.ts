import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface SurveyResponsesRow {
  id: string;
  club_id: string;
  survey_id: string;
  responses: unknown;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface SurveyResponsesListOptions {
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

export function toSurveyResponses(row: SurveyResponsesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    surveyId: row.survey_id ?? undefined,
    responses: row.responses ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type SurveyResponses = ReturnType<typeof toSurveyResponses>;

export class SurveyResponsesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    surveyId: string;
    responses?: string;
  }): Promise<SurveyResponsesRow> {
    const result = await this.db.query<SurveyResponsesRow>(
      `INSERT INTO rel_survey_responses
         (club_id, survey_id, responses)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        input.clubId,
        input.surveyId,
        input.responses,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create survey-responses record");
    }
    return row;
  }

  async findById(
    clubId: string,
    survey_responsesId: string,
  ): Promise<SurveyResponsesRow | null> {
    const result = await this.db.query<SurveyResponsesRow>(
      `SELECT * FROM rel_survey_responses
       WHERE club_id = $1 AND id = $2`,
      [clubId, survey_responsesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SurveyResponsesListOptions,
  ): Promise<{ rows: SurveyResponsesRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<SurveyResponsesRow>(
        `SELECT r.* FROM rel_survey_responses r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM rel_survey_responses r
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
    survey_responsesId: string,
    fields: {
      surveyId?: string;
      responses?: string;
    },
  ): Promise<SurveyResponsesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, survey_responsesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.surveyId !== undefined) {
      push("survey_id", fields.surveyId);
    }
    if (fields.responses !== undefined) {
      push("responses", fields.responses);
    }

    if (sets.length === 0) {
      return this.findById(clubId, survey_responsesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<SurveyResponsesRow>(
      `UPDATE rel_survey_responses
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
