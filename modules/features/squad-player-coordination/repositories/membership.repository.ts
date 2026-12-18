import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface SquadMembershipRow {
  id: string;
  club_id: string;
  squad_id: string;
  player_id: string;
  joined_on: string | Date | null;
  depth_order: number;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
  squad_name?: string | null;
}

export interface SquadMembershipListOptions {
  status?: string;
  squadId?: string;
  playerId?: string;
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
  return text === null ? null : text.slice(0, 10);
}

export function toSquadMembership(row: SquadMembershipRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    squadId: row.squad_id,
    playerId: row.player_id,
    playerName: row.player_name ?? undefined,
    squadName: row.squad_name ?? undefined,
    joinedOn: isoDate(row.joined_on) ?? undefined,
    depthOrder: row.depth_order ?? 0,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type SquadMembership = ReturnType<typeof toSquadMembership>;

export class SquadMembershipRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    squadId: string;
    playerId: string;
    joinedOn?: string;
    depthOrder?: number;
    status?: string;
  }): Promise<SquadMembershipRow> {
    const result = await this.db.query<SquadMembershipRow>(
      `INSERT INTO squad_memberships
         (club_id, squad_id, player_id, joined_on, depth_order, status)
       VALUES ($1, $2, $3, COALESCE($4::date, CURRENT_DATE),
               COALESCE($5::int, 0), COALESCE($6, 'active'))
       RETURNING *`,
      [
        input.clubId,
        input.squadId,
        input.playerId,
        input.joinedOn ?? null,
        input.depthOrder ?? null,
        input.status ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create squad membership");
    }
    return row;
  }

  async findById(
    clubId: string,
    membershipId: string,
  ): Promise<SquadMembershipRow | null> {
    const result = await this.db.query<SquadMembershipRow>(
      `SELECT m.*, p.full_name AS player_name, s.name AS squad_name
       FROM squad_memberships m
       LEFT JOIN squad_players p
             ON p.club_id = m.club_id AND p.id = m.player_id
       LEFT JOIN squad_squads s
             ON s.club_id = m.club_id AND s.id = m.squad_id
       WHERE m.club_id = $1 AND m.id = $2`,
      [clubId, membershipId],
    );
    return result.rows[0] ?? null;
  }

  async findActiveBySquadAndPlayer(
    clubId: string,
    squadId: string,
    playerId: string,
  ): Promise<SquadMembershipRow | null> {
    const result = await this.db.query<SquadMembershipRow>(
      `SELECT * FROM squad_memberships
       WHERE club_id = $1 AND squad_id = $2 AND player_id = $3
         AND status = 'active'
       LIMIT 1`,
      [clubId, squadId, playerId],
    );
    return result.rows[0] ?? null;
  }

  async listActiveSquadIdsForPlayer(
    clubId: string,
    playerId: string,
  ): Promise<string[]> {
    const result = await this.db.query<{ squad_id: string }>(
      `SELECT squad_id FROM squad_memberships
       WHERE club_id = $1 AND player_id = $2 AND status = 'active'`,
      [clubId, playerId],
    );
    return result.rows.map((row) => row.squad_id);
  }

  async list(
    clubId: string,
    options: SquadMembershipListOptions,
  ): Promise<{ rows: SquadMembershipRow[]; total: number }> {
    const conditions = ["m.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("m.status = ?", options.status);
    }
    if (options.squadId) {
      add("m.squad_id = ?", options.squadId);
    }
    if (options.playerId) {
      add("m.player_id = ?", options.playerId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<SquadMembershipRow>(
        `SELECT m.*, p.full_name AS player_name, s.name AS squad_name
         FROM squad_memberships m
         LEFT JOIN squad_players p
               ON p.club_id = m.club_id AND p.id = m.player_id
         LEFT JOIN squad_squads s
               ON s.club_id = m.club_id AND s.id = m.squad_id
         WHERE ${where}
         ORDER BY m.joined_on DESC NULLS LAST, m.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM squad_memberships m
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
    membershipId: string,
    fields: {
      joinedOn?: string | null;
      depthOrder?: number;
      status?: string;
    },
  ): Promise<SquadMembershipRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, membershipId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.joinedOn !== undefined) {
      push("joined_on", fields.joinedOn);
      sets[sets.length - 1] = sets[sets.length - 1]! + "::date";
    }
    if (fields.depthOrder !== undefined) {
      push("depth_order", fields.depthOrder);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, membershipId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<SquadMembershipRow>(
      `UPDATE squad_memberships
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
