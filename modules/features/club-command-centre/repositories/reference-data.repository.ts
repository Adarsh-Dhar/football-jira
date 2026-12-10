import type { SqlClient } from "../database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ReferenceDataRow {
  id: string;
  club_id: string | null;
  domain: string;
  key: string;
  label: string;
  sort_order: number;
  attributes: Record<string, unknown>;
  active: boolean;
  created_at: string | Date;
  updated_at: string | Date;
}

export function toReferenceData(row: ReferenceDataRow) {
  return {
    id: row.id,
    clubId: row.club_id ?? undefined,
    domain: row.domain,
    key: row.key,
    label: row.label,
    sortOrder: row.sort_order,
    attributes: row.attributes ?? {},
    active: row.active,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
    updatedAt:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : String(row.updated_at),
  };
}

export type ReferenceData = ReturnType<typeof toReferenceData>;

/**
 * Lookups against cmd_reference_data. Global rows
 * (club_id IS NULL) apply to every club; club-scoped rows
 * override them for that club only.
 */
export class ReferenceDataRepository {
  constructor(private readonly db: SqlClient) {}

  async findActive(
    domain: string,
    key: string,
    clubId?: string,
  ): Promise<ReferenceDataRow | null> {
    const result = clubId
      ? await this.db.query<ReferenceDataRow>(
          `SELECT * FROM cmd_reference_data
           WHERE domain = $1 AND key = $2 AND active
             AND (club_id IS NULL OR club_id = $3)
           ORDER BY club_id NULLS LAST
           LIMIT 1`,
          [domain, key, clubId],
        )
      : await this.db.query<ReferenceDataRow>(
          `SELECT * FROM cmd_reference_data
           WHERE domain = $1 AND key = $2 AND active
             AND club_id IS NULL
           LIMIT 1`,
          [domain, key],
        );
    return result.rows[0] ?? null;
  }

  async listActive(
    domain: string,
    clubId?: string,
  ): Promise<ReferenceDataRow[]> {
    const result = clubId
      ? await this.db.query<ReferenceDataRow>(
          `SELECT * FROM cmd_reference_data
           WHERE domain = $1 AND active
             AND (club_id IS NULL OR club_id = $2)
           ORDER BY sort_order, key`,
          [domain, clubId],
        )
      : await this.db.query<ReferenceDataRow>(
          `SELECT * FROM cmd_reference_data
           WHERE domain = $1 AND active AND club_id IS NULL
           ORDER BY sort_order, key`,
          [domain],
        );
    return result.rows;
  }

  async domainHasRows(domain: string): Promise<boolean> {
    const result = await this.db.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM cmd_reference_data
       WHERE domain = $1 AND active`,
      [domain],
    );
    return Number(result.rows[0]?.count ?? 0) > 0;
  }

  async insert(input: {
    domain: string;
    key: string;
    label: string;
    sortOrder?: number;
    attributes?: Record<string, unknown>;
    clubId?: string;
  }): Promise<ReferenceDataRow> {
    const result = await this.db.query<ReferenceDataRow>(
      `INSERT INTO cmd_reference_data
         (club_id, domain, key, label, sort_order, attributes)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb)
       ON CONFLICT DO NOTHING
       RETURNING *`,
      [
        input.clubId ?? null,
        input.domain,
        input.key,
        input.label,
        input.sortOrder ?? 0,
        JSON.stringify(input.attributes ?? {}),
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError(
        `Reference data already exists: ${input.domain}/${input.key}`,
      );
    }
    return row;
  }
}
