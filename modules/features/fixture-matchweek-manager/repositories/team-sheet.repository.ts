import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface TeamSheetRow {
  id: string;
  club_id: string;
  fixture_id: string;
  formation: string | null;
  starter_count: number | null;
  status: string;
  submitted_by: string | null;
  submitted_at: string | Date | null;
  created_at: string | Date;
  updated_at: string | Date;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

export function toTeamSheet(row: TeamSheetRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    fixtureId: row.fixture_id,
    formation: row.formation ?? undefined,
    starterCount: row.starter_count ?? undefined,
    status: row.status,
    submittedBy: row.submitted_by ?? undefined,
    submittedAt: iso(row.submitted_at) ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type TeamSheet = ReturnType<typeof toTeamSheet>;

/**
 * One team-sheet row per fixture. The sheet carries the chosen
 * formation and the expected number of pitch slots; the squad rows
 * themselves keep the per-player role assignments. `draft` sheets
 * can still be edited; `locked` sheets freeze the matchday squad.
 */
export class TeamSheetRepository {
  constructor(private readonly db: SqlClient) {}

  async findByFixture(
    clubId: string,
    fixtureId: string,
  ): Promise<TeamSheetRow | null> {
    const result = await this.db.query<TeamSheetRow>(
      `SELECT * FROM fixt_matchday_team_sheets
       WHERE club_id = $1 AND fixture_id = $2`,
      [clubId, fixtureId],
    );
    return result.rows[0] ?? null;
  }

  /**
   * Locking read of the team sheet. Must be called inside a
   * transaction: FOR UPDATE serialises slot assignment, squad
   * edits and finalisation against each other so a sheet cannot
   * be finalised while a slot is being reassigned.
   */
  async findByFixtureForUpdate(
    clubId: string,
    fixtureId: string,
  ): Promise<TeamSheetRow | null> {
    const result = await this.db.query<TeamSheetRow>(
      `SELECT * FROM fixt_matchday_team_sheets
       WHERE club_id = $1 AND fixture_id = $2
       FOR UPDATE`,
      [clubId, fixtureId],
    );
    return result.rows[0] ?? null;
  }

  async findById(
    clubId: string,
    sheetId: string,
  ): Promise<TeamSheetRow | null> {
    const result = await this.db.query<TeamSheetRow>(
      `SELECT * FROM fixt_matchday_team_sheets
       WHERE club_id = $1 AND id = $2`,
      [clubId, sheetId],
    );
    return result.rows[0] ?? null;
  }

  async create(input: {
    clubId: string;
    fixtureId: string;
    formation?: string;
    starterCount?: number;
  }): Promise<TeamSheetRow> {
    const result = await this.db.query<TeamSheetRow>(
      `INSERT INTO fixt_matchday_team_sheets
         (club_id, fixture_id, formation, starter_count)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.fixtureId,
        input.formation ?? null,
        input.starterCount ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create matchday team sheet");
    }
    return row;
  }

  async update(
    clubId: string,
    sheetId: string,
    fields: {
      formation?: string | null;
      starterCount?: number | null;
      status?: string;
      submittedBy?: string | null;
      submittedAt?: string | null;
    },
  ): Promise<TeamSheetRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, sheetId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.formation !== undefined) {
      push("formation", fields.formation);
    }
    if (fields.starterCount !== undefined) {
      push("starter_count", fields.starterCount);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }
    if (fields.submittedBy !== undefined) {
      push("submitted_by", fields.submittedBy);
    }
    if (fields.submittedAt !== undefined) {
      push("submitted_at", fields.submittedAt);
    }

    if (sets.length === 0) {
      return this.findById(clubId, sheetId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<TeamSheetRow>(
      `UPDATE fixt_matchday_team_sheets
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
