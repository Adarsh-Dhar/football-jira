import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface SetPieceRow {
  id: string;
  club_id: string;
  name: string;
  set_piece_type: string | null;
  diagram_ref: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface SetPieceListOptions {
  setPieceType?: string;
  search?: string;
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

export function toSetPiece(row: SetPieceRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name,
    setPieceType: row.set_piece_type ?? undefined,
    diagramRef: row.diagram_ref ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type SetPiece = ReturnType<typeof toSetPiece>;

export class SetPieceRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    name: string;
    setPieceType?: string;
    diagramRef?: string;
  }): Promise<SetPieceRow> {
    const result = await this.db.query<SetPieceRow>(
      `INSERT INTO tact_set_pieces
         (club_id, name, set_piece_type, diagram_ref)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.name,
        input.setPieceType ?? null,
        input.diagramRef ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create set piece");
    }
    return row;
  }

  async findById(
    clubId: string,
    setPieceId: string,
  ): Promise<SetPieceRow | null> {
    const result = await this.db.query<SetPieceRow>(
      `SELECT * FROM tact_set_pieces
       WHERE club_id = $1 AND id = $2`,
      [clubId, setPieceId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SetPieceListOptions,
  ): Promise<{ rows: SetPieceRow[]; total: number }> {
    const conditions = ["s.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.setPieceType) {
      add("s.set_piece_type = ?", options.setPieceType);
    }
    if (options.search) {
      params.push(`%${options.search}%`);
      conditions.push(`s.name ILIKE $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<SetPieceRow>(
        `SELECT s.* FROM tact_set_pieces s
         WHERE ${where}
         ORDER BY s.name
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM tact_set_pieces s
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
    setPieceId: string,
    fields: {
      name?: string;
      setPieceType?: string | null;
      diagramRef?: string | null;
    },
  ): Promise<SetPieceRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, setPieceId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.name !== undefined) {
      push("name", fields.name);
    }
    if (fields.setPieceType !== undefined) {
      push("set_piece_type", fields.setPieceType);
    }
    if (fields.diagramRef !== undefined) {
      push("diagram_ref", fields.diagramRef);
    }

    if (sets.length === 0) {
      return this.findById(clubId, setPieceId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<SetPieceRow>(
      `UPDATE tact_set_pieces
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
