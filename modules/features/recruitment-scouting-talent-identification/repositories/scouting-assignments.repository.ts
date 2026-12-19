import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ScoutingAssignmentsRow {
  id: string;
  club_id: string;
  title: string;
  scout_id: string | null;
  target_id: string | null;
  fixture_id: string | null;
  due_on: string | null;
  observation_note: string | null;
  status: string;
  completed_at: string | Date | null;
  jira_issue_id: string | null;
  jira_issue_key: string | null;
  jira_status: string | null;
  jira_status_category: string | null;
  jira_assignee_account_id: string | null;
  jira_due_on: string | null;
  jira_needs_review: boolean;
  jira_event_at: string | Date | null;
  jira_synced_at: string | Date | null;
  created_at: string | Date;
  updated_at: string | Date;
  scout_name?: string | null;
  target_name?: string | null;
  player_name?: string | null;
}

export interface ScoutingAssignmentsListOptions {
  status?: string;
  scoutId?: string;
  targetId?: string;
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

export function toScoutingAssignments(row: ScoutingAssignmentsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    scoutId: row.scout_id ?? undefined,
    targetId: row.target_id ?? undefined,
    fixtureId: row.fixture_id ?? undefined,
    dueOn: row.due_on ?? undefined,
    observationNote: row.observation_note ?? undefined,
    scoutName: row.scout_name ?? undefined,
    targetName: row.target_name ?? undefined,
    playerName: row.player_name ?? row.target_name ?? undefined,
    status: row.status,
    completedAt: iso(row.completed_at),
    jiraIssueId: row.jira_issue_id ?? undefined,
    jiraIssueKey: row.jira_issue_key ?? undefined,
    jiraStatus: row.jira_status ?? undefined,
    jiraStatusCategory: row.jira_status_category ?? undefined,
    jiraAssigneeAccountId: row.jira_assignee_account_id ?? undefined,
    jiraDueOn: row.jira_due_on ? String(row.jira_due_on).slice(0, 10) : undefined,
    jiraNeedsReview: Boolean(row.jira_needs_review),
    jiraSyncedAt: iso(row.jira_synced_at) ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ScoutingAssignments = ReturnType<typeof toScoutingAssignments>;

const SELECT_JOIN = `SELECT r.*, s.full_name AS scout_name, t.title AS target_name,
         p.full_name AS player_name
       FROM recruit_scouting_assignments r
       LEFT JOIN hr_staff s
             ON s.club_id = r.club_id AND s.id = r.scout_id
       LEFT JOIN recruit_targets t
             ON t.club_id = r.club_id AND t.id = r.target_id
       LEFT JOIN squad_players p
             ON p.club_id = t.club_id AND p.id = t.squad_player_id`;

export class ScoutingAssignmentsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    scoutId?: string;
    targetId?: string;
    fixtureId?: string;
    dueOn?: string;
    observationNote?: string;
  }): Promise<ScoutingAssignmentsRow> {
    const result = await this.db.query<ScoutingAssignmentsRow>(
      `INSERT INTO recruit_scouting_assignments
         (club_id, title, scout_id, target_id, fixture_id, due_on, observation_note)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.scoutId,
        input.targetId,
        input.fixtureId,
        input.dueOn,
        input.observationNote,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create scouting-assignments record");
    }
    return row;
  }

  async findById(
    clubId: string,
    scouting_assignmentsId: string,
  ): Promise<ScoutingAssignmentsRow | null> {
    const result = await this.db.query<ScoutingAssignmentsRow>(
      `${SELECT_JOIN}
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, scouting_assignmentsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ScoutingAssignmentsListOptions,
  ): Promise<{ rows: ScoutingAssignmentsRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];
    if (options.status !== undefined) {
      conditions.push(`r.status = $${params.length + 1}`);
      params.push(options.status);
    }
    if (options.scoutId !== undefined) {
      conditions.push(`r.scout_id = $${params.length + 1}`);
      params.push(options.scoutId);
    }
    if (options.targetId !== undefined) {
      conditions.push(`r.target_id = $${params.length + 1}`);
      params.push(options.targetId);
    }
    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ScoutingAssignmentsRow>(
        `${SELECT_JOIN}
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM recruit_scouting_assignments r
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
    scouting_assignmentsId: string,
    fields: {
      title?: string;
      scoutId?: string;
      targetId?: string;
      fixtureId?: string;
      dueOn?: string;
      observationNote?: string;
      status?: string;
      completedAt?: string | null;
      jiraIssueKey?: string;
      jiraIssueId?: string | null;
      jiraSyncedAt?: string;
    },
  ): Promise<ScoutingAssignmentsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, scouting_assignmentsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.scoutId !== undefined) {
      push("scout_id", fields.scoutId);
    }
    if (fields.targetId !== undefined) {
      push("target_id", fields.targetId);
    }
    if (fields.fixtureId !== undefined) {
      push("fixture_id", fields.fixtureId);
    }
    if (fields.dueOn !== undefined) {
      push("due_on", fields.dueOn);
    }
    if (fields.observationNote !== undefined) {
      push("observation_note", fields.observationNote);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }
    if (fields.completedAt !== undefined) {
      push("completed_at", fields.completedAt);
    }
    if (fields.jiraIssueKey !== undefined) {
      push("jira_issue_key", fields.jiraIssueKey);
    }
    if (fields.jiraIssueId !== undefined) {
      push("jira_issue_id", fields.jiraIssueId);
    }
    if (fields.jiraSyncedAt !== undefined) {
      push("jira_synced_at", fields.jiraSyncedAt);
    }

    if (sets.length === 0) {
      return this.findById(clubId, scouting_assignmentsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ScoutingAssignmentsRow>(
      `UPDATE recruit_scouting_assignments
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
