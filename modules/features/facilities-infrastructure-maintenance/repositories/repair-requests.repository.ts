import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface RepairRequestsRow {
  id: string;
  club_id: string;
  facility_id: string | null;
  title: string;
  description: string | null;
  priority: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  facility_name?: string | null;
}

export interface RepairRequestsListOptions {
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

export function toRepairRequests(row: RepairRequestsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    facilityId: row.facility_id ?? undefined,
    title: row.title ?? undefined,
    description: row.description ?? undefined,
    priority: row.priority ?? undefined,
    facilityName: row.facility_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type RepairRequests = ReturnType<typeof toRepairRequests>;

export class RepairRequestsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    facilityId?: string;
    title: string;
    description?: string;
    priority?: string;
  }): Promise<RepairRequestsRow> {
    const result = await this.db.query<RepairRequestsRow>(
      `INSERT INTO fac_repair_requests
         (club_id, facility_id, title, description, priority)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.facilityId,
        input.title,
        input.description,
        input.priority,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create repair-requests record");
    }
    return row;
  }

  async findById(
    clubId: string,
    repair_requestsId: string,
  ): Promise<RepairRequestsRow | null> {
    const result = await this.db.query<RepairRequestsRow>(
      `SELECT r.*, fc.name AS facility_name
       FROM fac_repair_requests r
       LEFT JOIN fac_facilities fc
             ON fc.club_id = r.club_id AND fc.id = r.facility_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, repair_requestsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: RepairRequestsListOptions,
  ): Promise<{ rows: RepairRequestsRow[]; total: number }> {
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
      this.db.query<RepairRequestsRow>(
        `SELECT r.*, fc.name AS facility_name
         FROM fac_repair_requests r
       LEFT JOIN fac_facilities fc
                      ON fc.club_id = r.club_id AND fc.id = r.facility_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fac_repair_requests r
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
    repair_requestsId: string,
    fields: {
      facilityId?: string;
      title?: string;
      description?: string;
      priority?: string;
      status?: string;
    },
  ): Promise<RepairRequestsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, repair_requestsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.facilityId !== undefined) {
      push("facility_id", fields.facilityId);
    }
    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.description !== undefined) {
      push("description", fields.description);
    }
    if (fields.priority !== undefined) {
      push("priority", fields.priority);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, repair_requestsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<RepairRequestsRow>(
      `UPDATE fac_repair_requests
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
