import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface InjuryRow {
  id: string;
  club_id: string;
  player_id: string;
  occurred_on: string | Date;
  location: string | null;
  classification_ref: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join squad_players.
  player_name?: string | null;
  player_squad_number?: number | null;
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

export function toInjury(row: InjuryRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    occurredOn: isoDate(row.occurred_on),
    location: row.location,
    classificationRef: row.classification_ref,
    status: row.status,
    playerName: row.player_name ?? undefined,
    playerSquadNumber: row.player_squad_number ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Injury = ReturnType<typeof toInjury>;

export interface InjuryListOptions {
    status?: string;
    playerId?: string;
    page: number;
    limit: number;
}

export class InjuryRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    occurredOn: string | Date;
    location?: string | null;
    classificationRef?: string | null;
  }): Promise<InjuryRow> {
    const result = await this.db.query<InjuryRow>(
      `INSERT INTO injury_injuries
         (club_id, player_id, occurred_on, location, classification_ref)
       VALUES ($1, $2, $3::date, $4, $5)
       RETURNING *`,
      [
input.clubId,
      input.playerId,
      input.occurredOn,
      input.location,
      input.classificationRef
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create injury");
    }
    return row;
  }

  async findById(
    clubId: string,
    injuryId: string,
  ): Promise<InjuryRow | null> {
    const result = await this.db.query<InjuryRow>(
      `SELECT x.*, p.full_name AS player_name, p.squad_number AS player_squad_number
       FROM injury_injuries x
       LEFT JOIN squad_players p
         ON p.club_id = x.club_id AND p.id = x.player_id
       WHERE x.club_id = $1 AND x.id = $2`,
      [clubId, injuryId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: InjuryListOptions,
  ): Promise<{ rows: InjuryRow[]; total: number }> {
    const conditions = ["x.club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`x.status = $${params.length}`);
    }
    if (options.playerId) {
      params.push(options.playerId);
      conditions.push(`x.player_id = $${params.length}`);
    }
    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<InjuryRow>(
        `SELECT x.*, p.full_name AS player_name, p.squad_number AS player_squad_number
         FROM injury_injuries x
         LEFT JOIN squad_players p
           ON p.club_id = x.club_id AND p.id = x.player_id
         WHERE ${where}
         ORDER BY x.occurred_on DESC, x.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM injury_injuries x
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
    injuryId: string,
    fields: {
    playerId?: string | null;
    occurredOn?: string | Date | null;
    location?: string | null;
    classificationRef?: string | null;
    status?: string | null;
    },
  ): Promise<InjuryRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, injuryId];

    if (fields.playerId !== undefined) {
      params.push(fields.playerId);
      sets.push(`player_id = $${params.length}`);
    }
    if (fields.occurredOn !== undefined) {
      params.push(fields.occurredOn);
      sets.push(`occurred_on = $${params.length}::date`);
    }
    if (fields.location !== undefined) {
      params.push(fields.location);
      sets.push(`location = $${params.length}`);
    }
    if (fields.classificationRef !== undefined) {
      params.push(fields.classificationRef);
      sets.push(`classification_ref = $${params.length}`);
    }
    if (fields.status !== undefined) {
      params.push(fields.status);
      sets.push(`status = $${params.length}`);
    }

    if (sets.length === 0) {
      return this.findById(clubId, injuryId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<InjuryRow>(
      `UPDATE injury_injuries
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
