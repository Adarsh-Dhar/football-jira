import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
} from "../database/index.ts";
import type { SqlClient } from "../database/database.types.ts";
import { createReportEvent } from "../events/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";

export const REPORT_TYPES = [
  "overview",
  "players",
  "teams",
  "attendance",
  "development",
  "assessments",
  "trials",
  "registrations",
  "coaches",
  "progression",
] as const;

export type ReportType = (typeof REPORT_TYPES)[number];

export interface ReportQuery {
  from?: string;
  to?: string;
  teamId?: string;
  playerId?: string;
  format?: "json" | "csv";
}

interface ReportResult {
  type: ReportType;
  generatedAt: string;
  filters: ReportQuery;
  data: Record<string, unknown>[];
}

function domainEventMeta(
  clubId: string,
  reportType: string,
) {
  return {
    clubId,
    aggregateType: "report",
    aggregateId: `${reportType}:${randomUUID()}`,
    correlationId: randomUUID(),
  };
}

function toCsv(
  rows: Record<string, unknown>[],
): string {
  const first = rows[0];
  if (!first) {
    return "";
  }
  const headers = Object.keys(first);
  const escape = (value: unknown): string => {
    if (value === null || value === undefined) {
      return "";
    }
    const text =
      typeof value === "object"
        ? JSON.stringify(value)
        : String(value);
    return /[",\n]/.test(text)
      ? `"${text.replace(/"/g, '""')}"`
      : text;
  };
  const lines = [
    headers.join(","),
    ...rows.map((row) =>
      headers.map((h) => escape(row[h])).join(","),
    ),
  ];
  return lines.join("\n");
}

export class ReportService {
  constructor(private readonly db: SqlClient) {}

  private async query(
    text: string,
    params: unknown[] = [],
  ): Promise<Record<string, unknown>[]> {
    const result = await this.db.query(text, params);
    return result.rows as Record<string, unknown>[];
  }

  /** Date-range clause shared by time-bounded reports. */
  private range(
    query: ReportQuery,
    column: string,
    params: unknown[],
  ): string {
    const clauses: string[] = [];
    if (query.from) {
      params.push(query.from);
      clauses.push(`${column} >= $${params.length}::date`);
    }
    if (query.to) {
      params.push(query.to);
      clauses.push(
        `${column} < ($${params.length}::date + interval '1 day')`,
      );
    }
    return clauses.length
      ? `AND ${clauses.join(" AND ")}`
      : "";
  }

  async generate(
    clubId: string,
    type: ReportType,
    query: ReportQuery,
  ): Promise<ReportResult> {
    let data: Record<string, unknown>[];

    switch (type) {
      case "overview":
        data = await this.overview(clubId);
        break;
      case "players":
        data = await this.players(clubId, query);
        break;
      case "teams":
        data = await this.teams(clubId);
        break;
      case "attendance":
        data = await this.attendance(clubId, query);
        break;
      case "development":
        data = await this.development(clubId, query);
        break;
      case "assessments":
        data = await this.assessments(clubId, query);
        break;
      case "trials":
        data = await this.trials(clubId, query);
        break;
      case "registrations":
        data = await this.registrations(clubId, query);
        break;
      case "coaches":
        data = await this.coaches(clubId);
        break;
      case "progression":
        data = await this.progression(clubId, query);
        break;
      default:
        data = [];
    }

    const result: ReportResult = {
      type,
      generatedAt: new Date().toISOString(),
      filters: query,
      data,
    };

    // Report generation is itself an auditable domain event.
    await new EventOutboxWriter(this.db).append(
      createReportEvent(
        "generated",
        { reportType: type, rowCount: data.length },
        domainEventMeta(clubId, type),
      ),
    );

    return result;
  }

  toCsvPayload(result: ReportResult): string {
    return toCsv(result.data);
  }

  private async overview(clubId: string) {
    return this.query(
      `SELECT
         (SELECT COUNT(*) FROM academy_players
           WHERE club_id = $1 AND status = 'active') AS active_players,
         (SELECT COUNT(*) FROM academy_players
           WHERE club_id = $1) AS total_players,
         (SELECT COUNT(*) FROM academy_teams
           WHERE club_id = $1 AND status = 'active') AS active_teams,
         (SELECT COUNT(*) FROM academy_coaches
           WHERE club_id = $1 AND status = 'active') AS active_coaches,
         (SELECT COUNT(*) FROM training_sessions
           WHERE club_id = $1 AND starts_at >= now()
             AND status = 'scheduled') AS upcoming_sessions,
         (SELECT COUNT(*) FROM trials
           WHERE club_id = $1 AND status = 'applied') AS pending_trials,
         (SELECT COUNT(*) FROM registrations
           WHERE club_id = $1 AND status = 'submitted')
           AS pending_registrations,
         (SELECT COUNT(*) FROM safeguarding_cases
           WHERE club_id = $1 AND status IN
             ('open', 'assigned', 'under_investigation'))
           AS open_safeguarding_cases`,
      [clubId],
    );
  }

  private async players(
    clubId: string,
    query: ReportQuery,
  ) {
    const params: unknown[] = [clubId];
    const clauses = ["p.club_id = $1"];
    if (query.teamId) {
      params.push(query.teamId);
      clauses.push(
        `EXISTS (
           SELECT 1 FROM team_players tp
           WHERE tp.player_id = p.id
             AND tp.team_id = $${params.length}
         )`,
      );
    }
    if (query.playerId) {
      params.push(query.playerId);
      clauses.push(`p.id = $${params.length}`);
    }

    return this.query(
      `SELECT p.status,
              p.gender,
              COUNT(*)::int AS player_count,
              AVG(EXTRACT(YEAR FROM age(p.date_of_birth)))::int
                AS average_age
       FROM academy_players p
       WHERE ${clauses.join(" AND ")}
       GROUP BY p.status, p.gender
       ORDER BY p.status, p.gender`,
      params,
    );
  }

  private async teams(clubId: string) {
    return this.query(
      `SELECT t.id AS team_id,
              t.name,
              t.age_group,
              t.category,
              t.season,
              t.status,
              COUNT(DISTINCT tp.player_id)::int AS player_count,
              COUNT(DISTINCT cta.coach_id)::int AS coach_count
       FROM academy_teams t
       LEFT JOIN team_players tp ON tp.team_id = t.id
       LEFT JOIN coach_team_assignments cta
         ON cta.team_id = t.id
       WHERE t.club_id = $1
       GROUP BY t.id, t.name, t.age_group, t.category,
                t.season, t.status
       ORDER BY t.name`,
      [clubId],
    );
  }

  private async attendance(
    clubId: string,
    query: ReportQuery,
  ) {
    const params: unknown[] = [clubId];
    const range = this.range(query, "ar.recorded_at", params);
    const teamClause = query.teamId
      ? (() => {
          params.push(query.teamId);
          return `AND ts.team_id = $${params.length}`;
        })()
      : "";

    return this.query(
      `SELECT ts.team_id,
              t.name AS team_name,
              ar.status,
              COUNT(*)::int AS record_count
       FROM attendance_records ar
       JOIN training_sessions ts ON ts.id = ar.session_id
       LEFT JOIN academy_teams t ON t.id = ts.team_id
       WHERE ar.club_id = $1
         ${range}
         ${teamClause}
       GROUP BY ts.team_id, t.name, ar.status
       ORDER BY ts.team_id, ar.status`,
      params,
    );
  }

  private async development(
    clubId: string,
    query: ReportQuery,
  ) {
    const params: unknown[] = [clubId];
    const playerClause = query.playerId
      ? (() => {
          params.push(query.playerId);
          return `AND dp.player_id = $${params.length}`;
        })()
      : "";

    return this.query(
      `SELECT dp.status AS plan_status,
              COUNT(DISTINCT dp.id)::int AS plan_count,
              COUNT(DISTINCT dg.id)::int AS goal_count,
              COUNT(DISTINCT dg.id) FILTER
                (WHERE dg.status = 'completed')::int
                AS completed_goals,
              ROUND(AVG(dg.progress))::int AS average_progress
       FROM development_plans dp
       LEFT JOIN development_goals dg ON dg.plan_id = dp.id
       WHERE dp.club_id = $1
         ${playerClause}
       GROUP BY dp.status
       ORDER BY dp.status`,
      params,
    );
  }

  private async assessments(
    clubId: string,
    query: ReportQuery,
  ) {
    const params: unknown[] = [clubId];
    const range = this.range(query, "a.assessment_date", params);
    const playerClause = query.playerId
      ? (() => {
          params.push(query.playerId);
          return `AND a.player_id = $${params.length}`;
        })()
      : "";

    return this.query(
      `SELECT a.status,
              COUNT(*)::int AS assessment_count,
              ROUND(AVG(a.overall_score), 2) AS average_score
       FROM assessments a
       WHERE a.club_id = $1
         ${range}
         ${playerClause}
       GROUP BY a.status
       ORDER BY a.status`,
      params,
    );
  }

  private async trials(clubId: string, query: ReportQuery) {
    const params: unknown[] = [clubId];
    const range = this.range(query, "t.applied_at", params);

    return this.query(
      `SELECT t.status,
              COUNT(*)::int AS trial_count,
              COUNT(*) FILTER (WHERE t.outcome IS NOT NULL)::int
                AS decided_count
       FROM trials t
       WHERE t.club_id = $1
         ${range}
       GROUP BY t.status
       ORDER BY t.status`,
      params,
    );
  }

  private async registrations(
    clubId: string,
    query: ReportQuery,
  ) {
    const params: unknown[] = [clubId];
    const playerClause = query.playerId
      ? (() => {
          params.push(query.playerId);
          return `AND r.player_id = $${params.length}`;
        })()
      : "";

    return this.query(
      `SELECT r.status,
              r.season,
              COUNT(*)::int AS registration_count,
              SUM(r.fee_amount) AS total_fees
       FROM registrations r
       WHERE r.club_id = $1
         ${playerClause}
       GROUP BY r.status, r.season
       ORDER BY r.season, r.status`,
      params,
    );
  }

  private async coaches(clubId: string) {
    return this.query(
      `SELECT c.id AS coach_id,
              c.first_name,
              c.last_name,
              c.status,
              COUNT(DISTINCT cta.team_id)::int AS team_count,
              COUNT(DISTINCT cq.id) FILTER
                (WHERE cq.expires_at IS NOT NULL
                   AND cq.expires_at < CURRENT_DATE + 90)
                ::int AS expiring_qualifications
       FROM academy_coaches c
       LEFT JOIN coach_team_assignments cta
         ON cta.coach_id = c.id
       LEFT JOIN coach_qualifications cq
         ON cq.coach_id = c.id
       WHERE c.club_id = $1
       GROUP BY c.id, c.first_name, c.last_name, c.status
       ORDER BY c.last_name, c.first_name`,
      [clubId],
    );
  }

  private async progression(
    clubId: string,
    query: ReportQuery,
  ) {
    const params: unknown[] = [clubId];
    const playerClause = query.playerId
      ? (() => {
          params.push(query.playerId);
          return `AND pt.player_id = $${params.length}`;
        })()
      : "";

    return this.query(
      `SELECT pt.status,
              COUNT(*)::int AS transition_count,
              COUNT(DISTINCT pt.player_id)::int AS player_count
       FROM player_transitions pt
       WHERE pt.club_id = $1
         ${playerClause}
       GROUP BY pt.status
       ORDER BY pt.status`,
      params,
    );
  }
}

export async function getReportService(): Promise<ReportService> {
  return new ReportService(await getDatabaseClient());
}
