import type { SqlClient } from "../database/database.types.ts";
import { databaseError } from "../errors/index.ts";

export interface CoachRow {
  id: string;
  club_id: string;
  user_id: string | null;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface CoachQualificationRow {
  id: string;
  club_id: string;
  coach_id: string;
  qualification: string;
  level: string | null;
  issuing_body: string | null;
  certificate_reference: string | null;
  issued_at: string | Date | null;
  expires_at: string | Date | null;
  verified: boolean;
  verified_by: string | null;
  verified_at: string | Date | null;
  document_id: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface CoachTeamAssignmentRow {
  id: string;
  club_id: string;
  coach_id: string;
  team_id: string;
  role: string;
  started_at: string | Date;
  ended_at: string | Date | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface CoachListOptions {
  status?: string;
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

function isoDate(value: string | Date | null | undefined): string | null {
  const text = iso(value);
  return text ? text.slice(0, 10) : null;
}

export function toCoach(row: CoachRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    userId: row.user_id ?? undefined,
    firstName: row.first_name,
    lastName: row.last_name,
    fullName: `${row.first_name} ${row.last_name}`,
    email: row.email ?? undefined,
    phone: row.phone ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Coach = ReturnType<typeof toCoach>;

export function toQualification(row: CoachQualificationRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    coachId: row.coach_id,
    qualification: row.qualification,
    level: row.level ?? undefined,
    issuingBody: row.issuing_body ?? undefined,
    certificateReference:
      row.certificate_reference ?? undefined,
    issuedAt: isoDate(row.issued_at) ?? undefined,
    expiresAt: isoDate(row.expires_at) ?? undefined,
    verified: row.verified,
    verifiedBy: row.verified_by ?? undefined,
    verifiedAt: iso(row.verified_at) ?? undefined,
    documentId: row.document_id ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export class CoachRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    firstName: string;
    lastName: string;
    email?: string;
    phone?: string;
    userId?: string;
  }): Promise<CoachRow> {
    const result = await this.db.query<CoachRow>(
      `INSERT INTO academy_coaches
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
      throw databaseError("Failed to create coach");
    }
    return row;
  }

  async findById(
    clubId: string,
    coachId: string,
  ): Promise<CoachRow | null> {
    const result = await this.db.query<CoachRow>(
      `SELECT * FROM academy_coaches
       WHERE club_id = $1 AND id = $2`,
      [clubId, coachId],
    );
    return result.rows[0] ?? null;
  }

  async findByUserId(
    clubId: string,
    userId: string,
  ): Promise<CoachRow | null> {
    const result = await this.db.query<CoachRow>(
      `SELECT * FROM academy_coaches
       WHERE club_id = $1 AND user_id = $2`,
      [clubId, userId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: CoachListOptions,
  ): Promise<{ rows: CoachRow[]; total: number }> {
    const conditions = ["c.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("c.status = ?", options.status);
    }
    if (options.search) {
      params.push(`%${options.search}%`);
      conditions.push(
        `(c.first_name ILIKE $${params.length} OR c.last_name ILIKE $${params.length} OR c.email ILIKE $${params.length})`,
      );
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<CoachRow>(
        `SELECT c.* FROM academy_coaches c
         WHERE ${where}
         ORDER BY c.last_name, c.first_name, c.id
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM academy_coaches c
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
    coachId: string,
    fields: {
      firstName?: string;
      lastName?: string;
      email?: string | null;
      phone?: string | null;
      status?: string;
    },
  ): Promise<CoachRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, coachId];

    const columns: Record<string, string> = {
      firstName: "first_name",
      lastName: "last_name",
      email: "email",
      phone: "phone",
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
      return this.findById(clubId, coachId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<CoachRow>(
      `UPDATE academy_coaches
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  async addQualification(input: {
    clubId: string;
    coachId: string;
    qualification: string;
    level?: string;
    issuingBody?: string;
    certificateReference?: string;
    issuedAt?: string;
    expiresAt?: string;
  }): Promise<CoachQualificationRow> {
    const result = await this.db.query<CoachQualificationRow>(
      `INSERT INTO coach_qualifications
         (club_id, coach_id, qualification, level, issuing_body,
          certificate_reference, issued_at, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7::date, $8::date)
       RETURNING *`,
      [
        input.clubId,
        input.coachId,
        input.qualification,
        input.level ?? null,
        input.issuingBody ?? null,
        input.certificateReference ?? null,
        input.issuedAt ?? null,
        input.expiresAt ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to add qualification");
    }
    return row;
  }

  async findQualification(
    clubId: string,
    coachId: string,
    qualificationId: string,
  ): Promise<CoachQualificationRow | null> {
    const result = await this.db.query<CoachQualificationRow>(
      `SELECT * FROM coach_qualifications
       WHERE club_id = $1 AND coach_id = $2 AND id = $3`,
      [clubId, coachId, qualificationId],
    );
    return result.rows[0] ?? null;
  }

  async updateQualification(
    clubId: string,
    coachId: string,
    qualificationId: string,
    fields: {
      qualification?: string;
      level?: string | null;
      issuingBody?: string | null;
      certificateReference?: string | null;
      issuedAt?: string | null;
      expiresAt?: string | null;
      verified?: boolean;
      verifiedBy?: string | null;
      verifiedAt?: string | null;
    },
  ): Promise<CoachQualificationRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, coachId, qualificationId];

    const columns: Record<string, string> = {
      qualification: "qualification",
      level: "level",
      issuingBody: "issuing_body",
      certificateReference: "certificate_reference",
      issuedAt: "issued_at",
      expiresAt: "expires_at",
      verified: "verified",
      verifiedBy: "verified_by",
      verifiedAt: "verified_at",
    };

    for (const [key, column] of Object.entries(columns)) {
      const value = fields[key as keyof typeof fields];
      if (value !== undefined) {
        params.push(value);
        sets.push(
          column === "issued_at" || column === "expires_at"
            ? `${column} = $${params.length}::date`
            : column === "verified_at"
              ? `${column} = $${params.length}::timestamptz`
              : `${column} = $${params.length}`,
        );
      }
    }

    if (sets.length === 0) {
      return this.findQualification(
        clubId,
        coachId,
        qualificationId,
      );
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<CoachQualificationRow>(
      `UPDATE coach_qualifications
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND coach_id = $2 AND id = $3
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  async listQualifications(
    clubId: string,
    coachId: string,
  ): Promise<CoachQualificationRow[]> {
    const result = await this.db.query<CoachQualificationRow>(
      `SELECT * FROM coach_qualifications
       WHERE club_id = $1 AND coach_id = $2
       ORDER BY expires_at NULLS LAST, created_at DESC`,
      [clubId, coachId],
    );
    return result.rows;
  }

  async getAssignedTeams(
    clubId: string,
    coachId: string,
  ): Promise<
    {
      assignment: CoachTeamAssignmentRow;
      team: {
        id: string;
        name: string;
        ageGroup: string;
        category: string;
        season: string;
        status: string;
      };
    }[]
  > {
    const result = await this.db.query<
      CoachTeamAssignmentRow & {
        team_name: string;
        team_age_group: string;
        team_category: string;
        team_season: string;
        team_status: string;
      }
    >(
      `SELECT cta.*, t.name AS team_name,
              t.age_group AS team_age_group,
              t.category AS team_category,
              t.season AS team_season,
              t.status AS team_status
       FROM coach_team_assignments cta
       JOIN academy_teams t
         ON t.id = cta.team_id AND t.club_id = cta.club_id
       WHERE cta.club_id = $1 AND cta.coach_id = $2
         AND cta.ended_at IS NULL
       ORDER BY t.season DESC, t.age_group`,
      [clubId, coachId],
    );

    return result.rows.map((row) => ({
      assignment: {
        id: row.id,
        club_id: row.club_id,
        coach_id: row.coach_id,
        team_id: row.team_id,
        role: row.role,
        started_at: row.started_at,
        ended_at: row.ended_at,
        created_at: row.created_at,
        updated_at: row.updated_at,
      },
      team: {
        id: row.team_id,
        name: row.team_name,
        ageGroup: row.team_age_group,
        category: row.team_category,
        season: row.team_season,
        status: row.team_status,
      },
    }));
  }

  async findExpiringQualifications(
    clubId: string,
    withinDays: number,
  ): Promise<CoachQualificationRow[]> {
    const result = await this.db.query<CoachQualificationRow>(
      `SELECT * FROM coach_qualifications
       WHERE club_id = $1
         AND verified = true
         AND expires_at IS NOT NULL
         AND expires_at <= CURRENT_DATE + ($2 || ' days')::interval
         AND expires_at >= CURRENT_DATE
       ORDER BY expires_at`,
      [clubId, String(withinDays)],
    );
    return result.rows;
  }
}
