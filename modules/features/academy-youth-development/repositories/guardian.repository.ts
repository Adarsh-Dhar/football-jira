import type { SqlClient } from "../database/database.types.ts";
import { databaseError } from "../errors/index.ts";

export interface GuardianRow {
  id: string;
  club_id: string;
  user_id: string | null;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  emergency_contact: boolean;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface PlayerGuardianRow {
  id: string;
  club_id: string;
  player_id: string;
  guardian_id: string;
  relationship: string;
  is_primary: boolean;
  can_collect: boolean;
  can_consent: boolean;
  active: boolean;
  contact_permissions: unknown;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface GuardianListOptions {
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

export function toGuardian(row: GuardianRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    userId: row.user_id ?? undefined,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email ?? undefined,
    phone: row.phone ?? undefined,
    address: row.address ?? undefined,
    emergencyContact: row.emergency_contact,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Guardian = ReturnType<typeof toGuardian>;

export function toPlayerGuardianLink(row: PlayerGuardianRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    guardianId: row.guardian_id,
    relationship: row.relationship,
    isPrimary: row.is_primary,
    canCollect: row.can_collect,
    canConsent: row.can_consent,
    active: row.active,
    contactPermissions: Array.isArray(row.contact_permissions)
      ? (row.contact_permissions as string[])
      : [],
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type PlayerGuardianLink = ReturnType<
  typeof toPlayerGuardianLink
>;

export class GuardianRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    userId?: string;
    firstName: string;
    lastName: string;
    email?: string;
    phone?: string;
  }): Promise<GuardianRow> {
    const result = await this.db.query<GuardianRow>(
      `INSERT INTO guardians
         (club_id, user_id, first_name, last_name, email, phone)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.userId ?? null,
        input.firstName,
        input.lastName,
        input.email ?? null,
        input.phone ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create guardian");
    }
    return row;
  }

  async findById(
    clubId: string,
    guardianId: string,
  ): Promise<GuardianRow | null> {
    const result = await this.db.query<GuardianRow>(
      `SELECT * FROM guardians
       WHERE club_id = $1 AND id = $2`,
      [clubId, guardianId],
    );
    return result.rows[0] ?? null;
  }

  async findByUserId(
    clubId: string,
    userId: string,
  ): Promise<GuardianRow | null> {
    const result = await this.db.query<GuardianRow>(
      `SELECT * FROM guardians
       WHERE club_id = $1 AND user_id = $2`,
      [clubId, userId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: GuardianListOptions,
  ): Promise<{ rows: GuardianRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.search) {
      params.push(`%${options.search}%`);
      conditions.push(
        `(first_name ILIKE $${params.length} OR last_name ILIKE $${params.length} OR email ILIKE $${params.length})`,
      );
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<GuardianRow>(
        `SELECT * FROM guardians
         WHERE ${where}
         ORDER BY last_name, first_name, id
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM guardians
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
    guardianId: string,
    fields: {
      firstName?: string;
      lastName?: string;
      email?: string | null;
      phone?: string | null;
    },
  ): Promise<GuardianRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, guardianId];

    const columns: Record<string, string> = {
      firstName: "first_name",
      lastName: "last_name",
      email: "email",
      phone: "phone",
    };

    for (const [key, column] of Object.entries(columns)) {
      const value = fields[key as keyof typeof fields];
      if (value !== undefined) {
        params.push(value);
        sets.push(`${column} = $${params.length}`);
      }
    }

    if (sets.length === 0) {
      return this.findById(clubId, guardianId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<GuardianRow>(
      `UPDATE guardians
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  async linkToPlayer(input: {
    clubId: string;
    playerId: string;
    guardianId: string;
    relationship: string;
    isPrimary?: boolean;
    canCollect?: boolean;
    canConsent?: boolean;
    contactPermissions?: string[];
  }): Promise<PlayerGuardianRow> {
    const result = await this.db.query<PlayerGuardianRow>(
      `INSERT INTO player_guardians
         (club_id, player_id, guardian_id, relationship,
          is_primary, can_collect, can_consent, contact_permissions)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)
       ON CONFLICT (player_id, guardian_id, relationship)
       DO UPDATE SET
         active = true,
         is_primary = EXCLUDED.is_primary,
         can_collect = EXCLUDED.can_collect,
         can_consent = EXCLUDED.can_consent,
         contact_permissions = EXCLUDED.contact_permissions,
         updated_at = now()
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.guardianId,
        input.relationship,
        input.isPrimary ?? false,
        input.canCollect ?? false,
        input.canConsent ?? false,
        JSON.stringify(input.contactPermissions ?? []),
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to link guardian to player");
    }
    return row;
  }

  async unlinkFromPlayer(input: {
    clubId: string;
    playerId: string;
    guardianId: string;
  }): Promise<boolean> {
    const result = await this.db.query(
      `UPDATE player_guardians
       SET active = false, updated_at = now()
       WHERE club_id = $1
         AND player_id = $2
         AND guardian_id = $3
         AND active`,
      [input.clubId, input.playerId, input.guardianId],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async getRelationship(input: {
    clubId: string;
    playerId: string;
    guardianId: string;
    activeOnly?: boolean;
  }): Promise<PlayerGuardianRow | null> {
    const result = await this.db.query<PlayerGuardianRow>(
      `SELECT * FROM player_guardians
       WHERE club_id = $1
         AND player_id = $2
         AND guardian_id = $3
         ${input.activeOnly ? "AND active" : ""}
       ORDER BY created_at DESC
       LIMIT 1`,
      [input.clubId, input.playerId, input.guardianId],
    );
    return result.rows[0] ?? null;
  }

  async listPlayerIdsForGuardian(
    clubId: string,
    guardianId: string,
  ): Promise<string[]> {
    const result = await this.db.query<{ player_id: string }>(
      `SELECT player_id FROM player_guardians
       WHERE club_id = $1 AND guardian_id = $2 AND active`,
      [clubId, guardianId],
    );
    return result.rows.map((row) => row.player_id);
  }

  async getGuardianPlayers(
    clubId: string,
    guardianId: string,
  ): Promise<
    {
      link: PlayerGuardianRow;
      player: {
        id: string;
        first_name: string;
        last_name: string;
        status: string;
        date_of_birth: string | Date;
      };
    }[]
  > {
    const result = await this.db.query<{
      link: PlayerGuardianRow;
      player: {
        id: string;
        first_name: string;
        last_name: string;
        status: string;
        date_of_birth: string | Date;
      };
    }>(
      `SELECT row_to_json(pg.*) AS link,
              json_build_object(
                'id', p.id,
                'first_name', p.first_name,
                'last_name', p.last_name,
                'status', p.status,
                'date_of_birth', p.date_of_birth
              ) AS player
       FROM player_guardians pg
       JOIN academy_players p
         ON p.id = pg.player_id AND p.club_id = pg.club_id
       WHERE pg.club_id = $1
         AND pg.guardian_id = $2
         AND pg.active
       ORDER BY p.last_name, p.first_name`,
      [clubId, guardianId],
    );
    return result.rows;
  }

  /** Update contact permissions on every active link. */
  async updateContactPermissionsForGuardian(input: {
    clubId: string;
    guardianId: string;
    contactPermissions: string[];
  }): Promise<PlayerGuardianRow[]> {
    const result = await this.db.query<PlayerGuardianRow>(
      `UPDATE player_guardians
       SET contact_permissions = $3::jsonb, updated_at = now()
       WHERE club_id = $1
         AND guardian_id = $2
         AND active
       RETURNING *`,
      [
        input.clubId,
        input.guardianId,
        JSON.stringify(input.contactPermissions),
      ],
    );
    return result.rows;
  }

  async updateContactPermissions(input: {
    clubId: string;
    playerId: string;
    guardianId: string;
    contactPermissions: string[];
  }): Promise<PlayerGuardianRow | null> {
    const result = await this.db.query<PlayerGuardianRow>(
      `UPDATE player_guardians
       SET contact_permissions = $4::jsonb, updated_at = now()
       WHERE club_id = $1
         AND player_id = $2
         AND guardian_id = $3
         AND active
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.guardianId,
        JSON.stringify(input.contactPermissions),
      ],
    );
    return result.rows[0] ?? null;
  }
}
