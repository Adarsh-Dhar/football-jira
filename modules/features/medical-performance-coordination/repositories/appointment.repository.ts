import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface AppointmentRow {
  id: string;
  club_id: string;
  player_id: string;
  appointment_type: string;
  scheduled_at: string | Date;
  clinician_id: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join squad_players.
  player_name?: string | null;
}

export interface AppointmentListOptions {
  status?: string;
  playerId?: string;
  clinicianId?: string;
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

export function toAppointment(row: AppointmentRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    appointmentType: row.appointment_type,
    scheduledAt: iso(row.scheduled_at),
    clinicianId: row.clinician_id ?? undefined,
    status: row.status,
    playerName: row.player_name ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Appointment = ReturnType<typeof toAppointment>;

export class AppointmentRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    appointmentType: string;
    scheduledAt: string;
    clinicianId?: string;
  }): Promise<AppointmentRow> {
    const result = await this.db.query<AppointmentRow>(
      `INSERT INTO medp_appointments
         (club_id, player_id, appointment_type, scheduled_at, clinician_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.appointmentType,
        input.scheduledAt,
        input.clinicianId ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create appointment");
    }
    return row;
  }

  async findById(
    clubId: string,
    appointmentId: string,
  ): Promise<AppointmentRow | null> {
    const result = await this.db.query<AppointmentRow>(
      `SELECT x.*, p.full_name AS player_name
       FROM medp_appointments x
       LEFT JOIN squad_players p
         ON p.club_id = x.club_id AND p.id = x.player_id
       WHERE x.club_id = $1 AND x.id = $2`,
      [clubId, appointmentId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AppointmentListOptions,
  ): Promise<{ rows: AppointmentRow[]; total: number }> {
    const conditions = ["x.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("x.status = ?", options.status);
    }
    if (options.playerId) {
      add("x.player_id = ?", options.playerId);
    }
    if (options.clinicianId) {
      add("x.clinician_id = ?", options.clinicianId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<AppointmentRow>(
        `SELECT x.*, p.full_name AS player_name
         FROM medp_appointments x
         LEFT JOIN squad_players p
           ON p.club_id = x.club_id AND p.id = x.player_id
         WHERE ${where}
         ORDER BY x.scheduled_at
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM medp_appointments x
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
    appointmentId: string,
    fields: {
      playerId?: string;
      appointmentType?: string;
      scheduledAt?: string;
      clinicianId?: string | null;
      status?: string;
    },
  ): Promise<AppointmentRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, appointmentId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.appointmentType !== undefined) {
      push("appointment_type", fields.appointmentType);
    }
    if (fields.scheduledAt !== undefined) {
      push("scheduled_at", fields.scheduledAt);
    }
    if (fields.clinicianId !== undefined) {
      push("clinician_id", fields.clinicianId);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, appointmentId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<AppointmentRow>(
      `UPDATE medp_appointments
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
