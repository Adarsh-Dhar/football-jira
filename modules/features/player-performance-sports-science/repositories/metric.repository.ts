import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface AthleteMappingRow {
  id: string;
  club_id: string;
  external_athlete_id: string;
  player_id: string;
  source: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface MetricObservationRow {
  id: string;
  club_id: string;
  import_id: string | null;
  player_id: string;
  metric_key: string;
  metric_value: number;
  metric_unit: string | null;
  session_date: string | Date;
  external_session_id: string | null;
  external_athlete_id: string | null;
  source: string | null;
  created_at: string | Date;
}

export interface MetricListOptions {
  playerId?: string;
  metricKey?: string;
  from?: string;
  to?: string;
  page: number;
  limit: number;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date ? value.toISOString() : String(value);
}

function isoDate(value: string | Date | null | undefined): string | null {
  const text = iso(value);
  return text === null ? null : text.slice(0, 10);
}

export function toAthleteMapping(row: AthleteMappingRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    externalAthleteId: row.external_athlete_id,
    playerId: row.player_id,
    source: row.source ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export function toMetricObservation(row: MetricObservationRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    importId: row.import_id ?? undefined,
    playerId: row.player_id,
    metricKey: row.metric_key,
    metricValue: row.metric_value,
    metricUnit: row.metric_unit ?? undefined,
    sessionDate: isoDate(row.session_date) ?? undefined,
    externalSessionId: row.external_session_id ?? undefined,
    externalAthleteId: row.external_athlete_id ?? undefined,
    source: row.source ?? undefined,
    createdAt: iso(row.created_at),
  };
}

export type AthleteMapping = ReturnType<typeof toAthleteMapping>;
export type MetricObservation = ReturnType<typeof toMetricObservation>;

export interface MetricObservationInput {
  clubId: string;
  importId?: string;
  playerId: string;
  metricKey: string;
  metricValue: number;
  metricUnit?: string;
  sessionDate: string;
  externalSessionId?: string;
  externalAthleteId?: string;
  source?: string;
}

export class MetricRepository {
  constructor(private readonly db: SqlClient) {}

  // ------------------------------------------------------- mappings --

  async upsertAthleteMapping(input: {
    clubId: string;
    externalAthleteId: string;
    playerId: string;
    source?: string;
  }): Promise<AthleteMappingRow> {
    const result = await this.db.query<AthleteMappingRow>(
      `INSERT INTO perf_athlete_mappings
         (club_id, external_athlete_id, player_id, source)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (club_id, external_athlete_id)
       DO UPDATE SET player_id = EXCLUDED.player_id,
                     source = EXCLUDED.source,
                     updated_at = now()
       RETURNING *`,
      [
        input.clubId,
        input.externalAthleteId,
        input.playerId,
        input.source ?? null,
      ],
    );
    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to upsert athlete mapping");
    }
    return row;
  }

  async listAthleteMappings(
    clubId: string,
  ): Promise<AthleteMappingRow[]> {
    const result = await this.db.query<AthleteMappingRow>(
      `SELECT * FROM perf_athlete_mappings
       WHERE club_id = $1
       ORDER BY external_athlete_id`,
      [clubId],
    );
    return result.rows;
  }

  // ---------------------------------------------------- observations --

  /**
   * Bulk-insert normalized metric rows. Callers are expected to
   * have already de-duplicated; a unique-violation surfaces as a
   * database error which aborts the surrounding transaction.
   */
  async createObservations(
    inputs: MetricObservationInput[],
  ): Promise<number> {
    if (inputs.length === 0) {
      return 0;
    }
    const columns = [
      "club_id",
      "import_id",
      "player_id",
      "metric_key",
      "metric_value",
      "metric_unit",
      "session_date",
      "external_session_id",
      "external_athlete_id",
      "source",
    ];
    const values: unknown[] = [];
    const tuples: string[] = [];
    inputs.forEach((input, rowIndex) => {
      const base = rowIndex * columns.length;
      tuples.push(
        `(${columns.map((_, i) => `$${base + i + 1}`).join(", ")})`,
      );
      values.push(
        input.clubId,
        input.importId ?? null,
        input.playerId,
        input.metricKey,
        input.metricValue,
        input.metricUnit ?? null,
        input.sessionDate,
        input.externalSessionId ?? null,
        input.externalAthleteId ?? null,
        input.source ?? null,
      );
    });
    await this.db.query(
      `INSERT INTO perf_metric_observations (${columns.join(", ")})
       VALUES ${tuples.join(", ")}`,
      values,
    );
    return inputs.length;
  }

  /**
   * True when an observation with the same natural key already
   * exists for the club. external_session_id NULLs compare equal so
   * manual entries without a session id still dedupe correctly.
   */
  async observationExists(input: {
    clubId: string;
    playerId: string;
    metricKey: string;
    sessionDate: string;
    externalSessionId?: string;
  }): Promise<boolean> {
    const result = await this.db.query<{ id: string }>(
      `SELECT id FROM perf_metric_observations
       WHERE club_id = $1 AND player_id = $2 AND metric_key = $3
         AND session_date = $4::date
         AND COALESCE(external_session_id, '') = COALESCE($5, '')
       LIMIT 1`,
      [
        input.clubId,
        input.playerId,
        input.metricKey,
        input.sessionDate,
        input.externalSessionId ?? null,
      ],
    );
    return result.rows.length > 0;
  }

  async listObservations(
    clubId: string,
    options: MetricListOptions,
  ): Promise<{ rows: MetricObservationRow[]; total: number }> {
    const conditions = ["o.club_id = $1"];
    const params: unknown[] = [clubId];
    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };
    if (options.playerId) add("o.player_id = ?", options.playerId);
    if (options.metricKey) add("o.metric_key = ?", options.metricKey);
    if (options.from) add("o.session_date >= ?::date", options.from);
    if (options.to) add("o.session_date <= ?::date", options.to);

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<MetricObservationRow>(
        `SELECT o.* FROM perf_metric_observations o
         WHERE ${where}
         ORDER BY o.session_date DESC, o.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM perf_metric_observations o
         WHERE ${where}`,
        params,
      ),
    ]);

    return {
      rows: rowsResult.rows,
      total: Number(countResult.rows[0]?.count ?? 0),
    };
  }

  /** Aggregate a metric over a period for dashboard totals. */
  async aggregateMetric(input: {
    clubId: string;
    playerId?: string;
    metricKey: string;
    from?: string;
    to?: string;
  }): Promise<{ total: number; sessions: number; latest: string | null }> {
    const conditions = ["club_id = $1", "metric_key = $2"];
    const params: unknown[] = [input.clubId, input.metricKey];
    if (input.playerId) {
      params.push(input.playerId);
      conditions.push(`player_id = $${params.length}`);
    }
    if (input.from) {
      params.push(input.from);
      conditions.push(`session_date >= $${params.length}::date`);
    }
    if (input.to) {
      params.push(input.to);
      conditions.push(`session_date <= $${params.length}::date`);
    }
    const result = await this.db.query<{
      total: string | null;
      sessions: string;
      latest: string | null;
    }>(
      `SELECT COALESCE(SUM(metric_value), 0)::text AS total,
              COUNT(DISTINCT external_session_id)::text AS sessions,
              MAX(session_date)::text AS latest
       FROM perf_metric_observations
       WHERE ${conditions.join(" AND ")}`,
      params,
    );
    const row = result.rows[0];
    return {
      total: Number(row?.total ?? 0),
      sessions: Number(row?.sessions ?? 0),
      latest: row?.latest ?? null,
    };
  }

  /** True when the player exists in this club's squad. */
  async clubPlayerExists(
    clubId: string,
    playerId: string,
  ): Promise<boolean> {
    const result = await this.db.query<{ id: string }>(
      `SELECT id FROM squad_players
       WHERE club_id = $1 AND id = $2
       LIMIT 1`,
      [clubId, playerId],
    );
    return result.rows.length > 0;
  }
}
