import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface CounsellingAppointmentsRow {
  id: string;
  club_id: string;
  player_id: string;
  scheduled_at: string;
  provider_ref: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface CounsellingAppointmentsListOptions {
  status?: string;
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

export function toCounsellingAppointments(row: CounsellingAppointmentsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    scheduledAt: iso(row.scheduled_at) ?? undefined,
    providerRef: row.provider_ref ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type CounsellingAppointments = ReturnType<typeof toCounsellingAppointments>;

export class CounsellingAppointmentsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    scheduledAt: string;
    providerRef?: string;
  }): Promise<CounsellingAppointmentsRow> {
    const result = await this.db.query<CounsellingAppointmentsRow>(
      `INSERT INTO welf_counselling_appointments
         (club_id, player_id, scheduled_at, provider_ref)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.scheduledAt,
        input.providerRef,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create counselling-appointments record");
    }
    return row;
  }

  async findById(
    clubId: string,
    counselling_appointmentsId: string,
  ): Promise<CounsellingAppointmentsRow | null> {
    const result = await this.db.query<CounsellingAppointmentsRow>(
      `SELECT * FROM welf_counselling_appointments
       WHERE club_id = $1 AND id = $2`,
      [clubId, counselling_appointmentsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: CounsellingAppointmentsListOptions,
  ): Promise<{ rows: CounsellingAppointmentsRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];
    if (options.status !== undefined) {
      conditions.push(`r.status = $${params.length + 1}`);
      params.push(options.status);
    }
    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<CounsellingAppointmentsRow>(
        `SELECT r.* FROM welf_counselling_appointments r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM welf_counselling_appointments r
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
    counselling_appointmentsId: string,
    fields: {
      playerId?: string;
      scheduledAt?: string;
      providerRef?: string;
      status?: string;
    },
  ): Promise<CounsellingAppointmentsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, counselling_appointmentsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.scheduledAt !== undefined) {
      push("scheduled_at", fields.scheduledAt);
    }
    if (fields.providerRef !== undefined) {
      push("provider_ref", fields.providerRef);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, counselling_appointmentsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<CounsellingAppointmentsRow>(
      `UPDATE welf_counselling_appointments
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
