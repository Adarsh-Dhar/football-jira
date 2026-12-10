import type { SqlClient } from "../database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface KpiRow {
  id: string;
  club_id: string;
  name: string;
  metric_key: string;
  target_value: string | number | null;
  current_value: string | number | null;
  period: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

function num(value: string | number | null): number | undefined {
  if (value === null || value === undefined) {
    return undefined;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function toKpi(row: KpiRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name,
    metricKey: row.metric_key,
    targetValue: num(row.target_value),
    currentValue: num(row.current_value),
    period: row.period ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Kpi = ReturnType<typeof toKpi>;

export interface KpiListOptions {
  status?: string;
  metricKey?: string;
  page: number;
  pageSize: number;
}

export class KpiRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    name: string;
    metricKey: string;
    targetValue?: number;
    currentValue?: number;
    period?: string;
  }): Promise<KpiRow> {
    const result = await this.db.query<KpiRow>(
      `INSERT INTO cmd_kpis
         (club_id, name, metric_key, target_value, current_value, period)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.name,
        input.metricKey,
        input.targetValue ?? null,
        input.currentValue ?? null,
        input.period ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create KPI");
    }
    return row;
  }

  async findById(
    clubId: string,
    kpiId: string,
  ): Promise<KpiRow | null> {
    const result = await this.db.query<KpiRow>(
      `SELECT * FROM cmd_kpis
       WHERE club_id = $1 AND id = $2`,
      [clubId, kpiId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: KpiListOptions,
  ): Promise<{ rows: KpiRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("status = ?", options.status);
    }
    if (options.metricKey) {
      add("metric_key = ?", options.metricKey);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.pageSize;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<KpiRow>(
        `SELECT * FROM cmd_kpis
         WHERE ${where}
         ORDER BY name
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.pageSize, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM cmd_kpis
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
    kpiId: string,
    fields: {
      name?: string;
      metricKey?: string;
      targetValue?: number | null;
      currentValue?: number | null;
      period?: string | null;
      status?: string;
    },
  ): Promise<KpiRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, kpiId];

    const columns: Record<string, string> = {
      name: "name",
      metricKey: "metric_key",
      targetValue: "target_value",
      currentValue: "current_value",
      period: "period",
      status: "status",
    };

    for (const [key, column] of Object.entries(columns)) {
      const value = fields[key as keyof typeof fields];
      if (value !== undefined) {
        params.push(value);
        sets.push(`${column} = $${params.length}`);
      }
    }

    if (sets.length === 0) {
      return this.findById(clubId, kpiId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<KpiRow>(
      `UPDATE cmd_kpis
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
