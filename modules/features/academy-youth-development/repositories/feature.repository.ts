import type { SqlClient } from "../database/database.types.ts";
import { databaseError } from "../errors/index.ts";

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

// ---------------------------------------------------------------------------
// Educational commitments
// ---------------------------------------------------------------------------

export interface EducationCommitmentRow {
  id: string;
  club_id: string;
  player_id: string;
  institution_name: string;
  level: string | null;
  enrollment_status: string;
  study_hours_per_week: string | number | null;
  start_date: string | Date | null;
  end_date: string | Date | null;
  notes: string | null;
  status: string;
  created_by: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export function toCommitment(row: EducationCommitmentRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    institutionName: row.institution_name,
    level: row.level ?? undefined,
    enrollmentStatus: row.enrollment_status,
    studyHoursPerWeek:
      row.study_hours_per_week === null
        ? undefined
        : Number(row.study_hours_per_week),
    startDate: isoDate(row.start_date) ?? undefined,
    endDate: isoDate(row.end_date) ?? undefined,
    notes: row.notes ?? undefined,
    status: row.status,
    createdBy: row.created_by ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type EducationCommitment = ReturnType<typeof toCommitment>;

export interface PagedResult<TRow> {
  rows: TRow[];
  total: number;
}

export class EducationRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    institutionName: string;
    level?: string;
    enrollmentStatus?: string;
    studyHoursPerWeek?: number;
    startDate?: string;
    endDate?: string;
    notes?: string;
    createdBy?: string;
  }): Promise<EducationCommitmentRow> {
    const result = await this.db.query<EducationCommitmentRow>(
      `INSERT INTO education_commitments
         (club_id, player_id, institution_name, level,
          enrollment_status, study_hours_per_week,
          start_date, end_date, notes, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7::date, $8::date, $9, $10)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.institutionName,
        input.level ?? null,
        input.enrollmentStatus ?? "enrolled",
        input.studyHoursPerWeek ?? null,
        input.startDate ?? null,
        input.endDate ?? null,
        input.notes ?? null,
        input.createdBy ?? null,
      ],
    );
    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create education commitment");
    }
    return row;
  }

  async findById(
    clubId: string,
    id: string,
  ): Promise<EducationCommitmentRow | null> {
    const result = await this.db.query<EducationCommitmentRow>(
      `SELECT * FROM education_commitments
       WHERE club_id = $1 AND id = $2`,
      [clubId, id],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: {
      playerId?: string;
      status?: string;
      page: number;
      limit: number;
    },
  ): Promise<PagedResult<EducationCommitmentRow>> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];
    if (options.playerId) {
      params.push(options.playerId);
      conditions.push(`player_id = $${params.length}`);
    }
    if (options.status) {
      params.push(options.status);
      conditions.push(`status = $${params.length}`);
    }
    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rows, count] = await Promise.all([
      this.db.query<EducationCommitmentRow>(
        `SELECT * FROM education_commitments
         WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count
         FROM education_commitments WHERE ${where}`,
        params,
      ),
    ]);
    return {
      rows: rows.rows,
      total: Number(count.rows[0]?.count ?? 0),
    };
  }

  async update(
    clubId: string,
    id: string,
    fields: Record<string, unknown>,
  ): Promise<EducationCommitmentRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, id];
    const allowed: Record<string, string> = {
      institutionName: "institution_name",
      level: "level",
      enrollmentStatus: "enrollment_status",
      studyHoursPerWeek: "study_hours_per_week",
      startDate: "start_date",
      endDate: "end_date",
      notes: "notes",
      status: "status",
    };
    for (const [key, column] of Object.entries(allowed)) {
      if (fields[key] !== undefined) {
        params.push(fields[key]);
        sets.push(
          column === "start_date" || column === "end_date"
            ? `${column} = $${params.length}::date`
            : `${column} = $${params.length}`,
        );
      }
    }
    if (sets.length === 0) {
      return this.findById(clubId, id);
    }
    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);
    const result = await this.db.query<EducationCommitmentRow>(
      `UPDATE education_commitments
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}

// ---------------------------------------------------------------------------
// Scholarships
// ---------------------------------------------------------------------------

export interface ScholarshipRow {
  id: string;
  club_id: string;
  player_id: string;
  name: string;
  description: string | null;
  amount: string | number | null;
  currency: string;
  status: string;
  period_start: string | Date | null;
  period_end: string | Date | null;
  awarded_by: string | null;
  awarded_at: string | Date | null;
  notes: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export function toScholarship(row: ScholarshipRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    name: row.name,
    description: row.description ?? undefined,
    amount:
      row.amount === null ? undefined : Number(row.amount),
    currency: row.currency,
    status: row.status,
    periodStart: isoDate(row.period_start) ?? undefined,
    periodEnd: isoDate(row.period_end) ?? undefined,
    awardedBy: row.awarded_by ?? undefined,
    awardedAt: iso(row.awarded_at) ?? undefined,
    notes: row.notes ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Scholarship = ReturnType<typeof toScholarship>;

export class ScholarshipRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    name: string;
    description?: string;
    amount?: number;
    currency?: string;
    periodStart?: string;
    periodEnd?: string;
    notes?: string;
  }): Promise<ScholarshipRow> {
    const result = await this.db.query<ScholarshipRow>(
      `INSERT INTO scholarships
         (club_id, player_id, name, description, amount,
          currency, period_start, period_end, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7::date, $8::date, $9)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.name,
        input.description ?? null,
        input.amount ?? null,
        input.currency ?? "GBP",
        input.periodStart ?? null,
        input.periodEnd ?? null,
        input.notes ?? null,
      ],
    );
    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create scholarship");
    }
    return row;
  }

  async findById(
    clubId: string,
    id: string,
  ): Promise<ScholarshipRow | null> {
    const result = await this.db.query<ScholarshipRow>(
      `SELECT * FROM scholarships
       WHERE club_id = $1 AND id = $2`,
      [clubId, id],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: {
      playerId?: string;
      status?: string;
      page: number;
      limit: number;
    },
  ): Promise<PagedResult<ScholarshipRow>> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];
    if (options.playerId) {
      params.push(options.playerId);
      conditions.push(`player_id = $${params.length}`);
    }
    if (options.status) {
      params.push(options.status);
      conditions.push(`status = $${params.length}`);
    }
    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rows, count] = await Promise.all([
      this.db.query<ScholarshipRow>(
        `SELECT * FROM scholarships
         WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count
         FROM scholarships WHERE ${where}`,
        params,
      ),
    ]);
    return {
      rows: rows.rows,
      total: Number(count.rows[0]?.count ?? 0),
    };
  }

  async update(
    clubId: string,
    id: string,
    fields: Record<string, unknown>,
  ): Promise<ScholarshipRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, id];
    const allowed: Record<string, string> = {
      name: "name",
      description: "description",
      amount: "amount",
      currency: "currency",
      status: "status",
      periodStart: "period_start",
      periodEnd: "period_end",
      awardedBy: "awarded_by",
      awardedAt: "awarded_at",
      notes: "notes",
    };
    for (const [key, column] of Object.entries(allowed)) {
      if (fields[key] !== undefined) {
        params.push(fields[key]);
        sets.push(
          column === "period_start" || column === "period_end"
            ? `${column} = $${params.length}::date`
            : column === "awarded_at"
              ? `${column} = $${params.length}::timestamptz`
              : `${column} = $${params.length}`,
        );
      }
    }
    if (sets.length === 0) {
      return this.findById(clubId, id);
    }
    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);
    const result = await this.db.query<ScholarshipRow>(
      `UPDATE scholarships
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}

// ---------------------------------------------------------------------------
// Loan / development placements
// ---------------------------------------------------------------------------

export interface PlayerPlacementRow {
  id: string;
  club_id: string;
  player_id: string;
  placement_type: string;
  host_organization: string;
  host_team_name: string | null;
  start_date: string | Date;
  end_date: string | Date | null;
  status: string;
  objective: string | null;
  outcome: string | null;
  approved_by: string | null;
  approved_at: string | Date | null;
  created_by: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export function toPlacement(row: PlayerPlacementRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    placementType: row.placement_type,
    hostOrganization: row.host_organization,
    hostTeamName: row.host_team_name ?? undefined,
    startDate: isoDate(row.start_date),
    endDate: isoDate(row.end_date) ?? undefined,
    status: row.status,
    objective: row.objective ?? undefined,
    outcome: row.outcome ?? undefined,
    approvedBy: row.approved_by ?? undefined,
    approvedAt: iso(row.approved_at) ?? undefined,
    createdBy: row.created_by ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type PlayerPlacement = ReturnType<typeof toPlacement>;

export class PlacementRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    placementType: string;
    hostOrganization: string;
    hostTeamName?: string;
    startDate: string;
    endDate?: string;
    objective?: string;
    createdBy?: string;
  }): Promise<PlayerPlacementRow> {
    const result = await this.db.query<PlayerPlacementRow>(
      `INSERT INTO player_placements
         (club_id, player_id, placement_type, host_organization,
          host_team_name, start_date, end_date, objective,
          created_by)
       VALUES ($1, $2, $3, $4, $5, $6::date, $7::date, $8, $9)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.placementType,
        input.hostOrganization,
        input.hostTeamName ?? null,
        input.startDate,
        input.endDate ?? null,
        input.objective ?? null,
        input.createdBy ?? null,
      ],
    );
    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create placement");
    }
    return row;
  }

  async findById(
    clubId: string,
    id: string,
  ): Promise<PlayerPlacementRow | null> {
    const result = await this.db.query<PlayerPlacementRow>(
      `SELECT * FROM player_placements
       WHERE club_id = $1 AND id = $2`,
      [clubId, id],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: {
      playerId?: string;
      status?: string;
      placementType?: string;
      page: number;
      limit: number;
    },
  ): Promise<PagedResult<PlayerPlacementRow>> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];
    if (options.playerId) {
      params.push(options.playerId);
      conditions.push(`player_id = $${params.length}`);
    }
    if (options.status) {
      params.push(options.status);
      conditions.push(`status = $${params.length}`);
    }
    if (options.placementType) {
      params.push(options.placementType);
      conditions.push(`placement_type = $${params.length}`);
    }
    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rows, count] = await Promise.all([
      this.db.query<PlayerPlacementRow>(
        `SELECT * FROM player_placements
         WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count
         FROM player_placements WHERE ${where}`,
        params,
      ),
    ]);
    return {
      rows: rows.rows,
      total: Number(count.rows[0]?.count ?? 0),
    };
  }

  async update(
    clubId: string,
    id: string,
    fields: Record<string, unknown>,
  ): Promise<PlayerPlacementRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, id];
    const allowed: Record<string, string> = {
      placementType: "placement_type",
      hostOrganization: "host_organization",
      hostTeamName: "host_team_name",
      startDate: "start_date",
      endDate: "end_date",
      status: "status",
      objective: "objective",
      outcome: "outcome",
      approvedBy: "approved_by",
      approvedAt: "approved_at",
    };
    for (const [key, column] of Object.entries(allowed)) {
      if (fields[key] !== undefined) {
        params.push(fields[key]);
        sets.push(
          column === "start_date" || column === "end_date"
            ? `${column} = $${params.length}::date`
            : column === "approved_at"
              ? `${column} = $${params.length}::timestamptz`
              : `${column} = $${params.length}`,
        );
      }
    }
    if (sets.length === 0) {
      return this.findById(clubId, id);
    }
    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);
    const result = await this.db.query<PlayerPlacementRow>(
      `UPDATE player_placements
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}

// ---------------------------------------------------------------------------
// Match fixtures
// ---------------------------------------------------------------------------

export interface FixtureRow {
  id: string;
  club_id: string;
  team_id: string | null;
  competition: string | null;
  round: string | null;
  opponent_name: string | null;
  opponent_team_id: string | null;
  is_home: boolean;
  scheduled_at: string | Date;
  venue: string | null;
  status: string;
  home_score: number | null;
  away_score: number | null;
  notes: string | null;
  created_by: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export function toFixture(row: FixtureRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    teamId: row.team_id ?? undefined,
    competition: row.competition ?? undefined,
    round: row.round ?? undefined,
    opponentName: row.opponent_name ?? undefined,
    opponentTeamId: row.opponent_team_id ?? undefined,
    isHome: row.is_home,
    scheduledAt: iso(row.scheduled_at),
    venue: row.venue ?? undefined,
    status: row.status,
    homeScore: row.home_score ?? undefined,
    awayScore: row.away_score ?? undefined,
    notes: row.notes ?? undefined,
    createdBy: row.created_by ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Fixture = ReturnType<typeof toFixture>;

export class FixtureRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    teamId?: string;
    competition?: string;
    round?: string;
    opponentName?: string;
    opponentTeamId?: string;
    isHome?: boolean;
    scheduledAt: string;
    venue?: string;
    notes?: string;
    createdBy?: string;
  }): Promise<FixtureRow> {
    const result = await this.db.query<FixtureRow>(
      `INSERT INTO fixtures
         (club_id, team_id, competition, round, opponent_name,
          opponent_team_id, is_home, scheduled_at, venue,
          notes, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7,
               $8::timestamptz, $9, $10, $11)
       RETURNING *`,
      [
        input.clubId,
        input.teamId ?? null,
        input.competition ?? null,
        input.round ?? null,
        input.opponentName ?? null,
        input.opponentTeamId ?? null,
        input.isHome ?? true,
        input.scheduledAt,
        input.venue ?? null,
        input.notes ?? null,
        input.createdBy ?? null,
      ],
    );
    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create fixture");
    }
    return row;
  }

  async findById(
    clubId: string,
    id: string,
  ): Promise<FixtureRow | null> {
    const result = await this.db.query<FixtureRow>(
      `SELECT * FROM fixtures
       WHERE club_id = $1 AND id = $2`,
      [clubId, id],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: {
      teamId?: string;
      status?: string;
      from?: string;
      to?: string;
      page: number;
      limit: number;
    },
  ): Promise<PagedResult<FixtureRow>> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];
    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };
    if (options.teamId) {
      add("team_id = ?", options.teamId);
    }
    if (options.status) {
      add("status = ?", options.status);
    }
    if (options.from) {
      add("scheduled_at >= ?::date", options.from);
    }
    if (options.to) {
      add(
        "scheduled_at < (?::date + interval '1 day')",
        options.to,
      );
    }
    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rows, count] = await Promise.all([
      this.db.query<FixtureRow>(
        `SELECT * FROM fixtures
         WHERE ${where}
         ORDER BY scheduled_at
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count
         FROM fixtures WHERE ${where}`,
        params,
      ),
    ]);
    return {
      rows: rows.rows,
      total: Number(count.rows[0]?.count ?? 0),
    };
  }

  async update(
    clubId: string,
    id: string,
    fields: Record<string, unknown>,
  ): Promise<FixtureRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, id];
    const allowed: Record<string, string> = {
      teamId: "team_id",
      competition: "competition",
      round: "round",
      opponentName: "opponent_name",
      opponentTeamId: "opponent_team_id",
      isHome: "is_home",
      scheduledAt: "scheduled_at",
      venue: "venue",
      status: "status",
      homeScore: "home_score",
      awayScore: "away_score",
      notes: "notes",
    };
    for (const [key, column] of Object.entries(allowed)) {
      if (fields[key] !== undefined) {
        params.push(fields[key]);
        sets.push(
          column === "scheduled_at"
            ? `${column} = $${params.length}::timestamptz`
            : `${column} = $${params.length}`,
        );
      }
    }
    if (sets.length === 0) {
      return this.findById(clubId, id);
    }
    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);
    const result = await this.db.query<FixtureRow>(
      `UPDATE fixtures
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
