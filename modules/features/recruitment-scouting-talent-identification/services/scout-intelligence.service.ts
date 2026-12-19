// Scout Intelligence read service - the single data source behind
// the /forge/rovo/* endpoints, the Scout Intelligence Rovo agent and
// the scouting MCP tools.
//
// Every function is READ-ONLY and returns an explicit allow-list of
// fields. Whole repository rows are never spread into a response:
// medical requests, due-diligence records, approvals and contract /
// financial terms are structurally absent because they are never
// selected here. Report visibility mirrors the Reports screen -
// callers without a reviewer grant (report-manage or
// approvals.approve, which the recruitment director holds) only see
// their own submitted reports.
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { hasPermission } from "../../../shared/permissions/index.ts";
import { Permission } from "../policies/permissions.ts";
import { TargetsRepository } from "../repositories/targets.repository.ts";
import { ScoutingReportsRepository } from "../repositories/scouting-reports.repository.ts";
import { ScoutingAssignmentsRepository } from "../repositories/scouting-assignments.repository.ts";
import { ShortlistTargetsRepository } from "../repositories/shortlist-targets.repository.ts";
import { ScoutAccountsRepository } from "../repositories/scout-accounts.repository.ts";
import { ShortlistsRepository } from "../repositories/shortlists.repository.ts";
import { invalidInput, targetsNotFound } from "../errors/index.ts";
import {
  COMPARISON_RATINGS,
  buildComparison,
} from "../utils/index.ts";
import type { ComparisonReportInput } from "../utils/index.ts";
import type { ScoutingCaller } from "./scouting-assignments.service.ts";

const MAX_TARGETS_PAGE = 100;
const MAX_COMPARE_TARGETS = 6;

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

function canManageReports(caller?: ScoutingCaller): boolean {
  if (!caller) return true;
  const permissions = caller.permissions ?? [];
  return (
    hasPermission(permissions, Permission.ScoutingReportsManage) ||
    hasPermission(permissions, Permission.ApprovalsApprove)
  );
}

// ------------------------------------------------------- allow-lists --

function publicTarget(row: {
  id: string;
  title: string;
  position?: string | null;
  current_club?: string | null;
  current_league?: string | null;
  nationality?: string | null;
  date_of_birth?: string | Date | null;
  preferred_foot?: string | null;
  height_cm?: number | null;
  status: string;
  player_name?: string | null;
}) {
  return {
    id: row.id,
    name: row.player_name ?? row.title,
    position: row.position ?? null,
    currentClub: row.current_club ?? null,
    currentLeague: row.current_league ?? null,
    nationality: row.nationality ?? null,
    dateOfBirth: iso(row.date_of_birth),
    preferredFoot: row.preferred_foot ?? null,
    heightCm: row.height_cm ?? null,
    status: row.status,
  };
}

type ReportRatings = Partial<Record<string, number | null>>;

function publicReport(row: {
  id: string;
  title?: string | null;
  target_id: string | null;
  author_name?: string | null;
  assignment_id: string | null;
  recommendation: string | null;
  confidence: string | null;
  strengths: string | null;
  weaknesses: string | null;
  match_evidence?: string | null;
  summary: string | null;
  submitted_at: string | Date | null;
  first_touch: number | null;
  passing: number | null;
  dribbling: number | null;
  finishing: number | null;
  tactical_understanding: number | null;
  physical: number | null;
  mental: number | null;
  positional_suitability: number | null;
  potential: number | null;
}) {
  const ratings: Record<string, number> = {};
  const snake: Record<string, number | null> = {
    firstTouch: row.first_touch,
    passing: row.passing,
    dribbling: row.dribbling,
    finishing: row.finishing,
    tacticalUnderstanding: row.tactical_understanding,
    physical: row.physical,
    mental: row.mental,
    positionalSuitability: row.positional_suitability,
    potential: row.potential,
  };
  for (const [key, value] of Object.entries(snake)) {
    if (typeof value === "number") ratings[key] = value;
  }
  return {
    id: row.id,
    title: row.title ?? null,
    targetId: row.target_id,
    scoutName: row.author_name ?? null,
    assignmentId: row.assignment_id,
    recommendation: row.recommendation,
    confidence: row.confidence,
    ratings,
    strengths: row.strengths,
    weaknesses: row.weaknesses,
    matchEvidence: row.match_evidence ?? null,
    summary: row.summary,
    submittedAt: iso(row.submitted_at),
  };
}

function publicAssignment(row: {
  id: string;
  title: string;
  scout_id: string | null;
  target_id: string | null;
  fixture_id: string | null;
  due_on: string | null;
  status: string;
  completed_at: string | Date | null;
  scout_name?: string | null;
  target_name?: string | null;
  jira_issue_key?: string | null;
  jira_status?: string | null;
}) {
  return {
    id: row.id,
    title: row.title,
    scoutName: row.scout_name ?? null,
    targetId: row.target_id,
    targetName: row.target_name ?? null,
    fixtureId: row.fixture_id,
    dueOn: row.due_on,
    status: row.status,
    completedAt: iso(row.completed_at),
    jiraIssueKey: row.jira_issue_key ?? null,
    jiraStatus: row.jira_status ?? null,
  };
}

// ----------------------------------------------------------------- API --

export interface ScoutIntelligenceListTargetsQuery {
  search?: string;
  position?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export class ScoutIntelligenceService {
  constructor(private readonly db: SqlClient) {}

  /** Searchable player target list (recruit_targets). */
  async listTargets(clubId: string, query: ScoutIntelligenceListTargetsQuery) {
    const page = query.page ?? 1;
    const limit = Math.min(query.pageSize ?? 25, MAX_TARGETS_PAGE);
    const { rows, total } = await new TargetsRepository(this.db).list(clubId, {
      status: query.status,
      position: query.position,
      search: query.search,
      page,
      limit,
    });
    return {
      data: rows.map(publicTarget),
      meta: { total, page, pageSize: limit },
    };
  }

  /**
   * One player's scouting profile: the target record, every
   * SUBMITTED report visible to the caller and the assignments
   * booked against them. Drafts never appear. Assignments follow
   * the same ownership rule as listAssignments: callers without the
   * manage grant only see work booked to their own linked staff
   * record, so one scout can never read a colleague's assignment
   * metadata (Jira keys, due dates, notes) through this endpoint.
   */
  async getPlayerProfile(clubId: string, targetId: string, caller?: ScoutingCaller) {
    const target = await new TargetsRepository(this.db).findById(clubId, targetId);
    if (!target) throw targetsNotFound(targetId);

    const reports = await this.submittedReportsFor(
      clubId,
      [targetId],
      caller,
    );

    // Same ownership rule as listAssignments: callers without the
    // manage grant are scoped to their own linked staff record; a
    // caller with no linked record sees no assignments at all.
    const assignmentsRepo = new ScoutingAssignmentsRepository(this.db);
    const scopedToSelf =
      !caller ||
      !hasPermission(
        caller.permissions ?? [],
        Permission.ScoutingAssignmentsManage,
      );
    let staffId: string | null = null;
    if (scopedToSelf) {
      staffId = caller?.userId
        ? (await new ScoutAccountsRepository(this.db).findByUser(
            clubId,
            caller.userId,
          ))?.staff_id ?? null
        : null;
      if (!staffId) {
        return {
          player: publicTarget(target),
          reports: reports.map(publicReport),
          assignments: [],
        };
      }
    }
    const assignments = await assignmentsRepo.list(clubId, {
      targetId,
      ...(staffId ? { scoutId: staffId } : {}),
      page: 1,
      limit: MAX_TARGETS_PAGE,
    });

    return {
      player: publicTarget(target),
      reports: reports.map(publicReport),
      assignments: assignments.rows.map(publicAssignment),
    };
  }

  /**
   * Scouting assignments. Non-manager callers are scoped to their
   * own linked staff record exactly like the Assignments screen.
   */
  async listAssignments(
    clubId: string,
    query: { status?: string; scoutId?: string; page?: number; pageSize?: number },
    caller?: ScoutingCaller,
  ) {
    const page = query.page ?? 1;
    const limit = Math.min(query.pageSize ?? 25, MAX_TARGETS_PAGE);

    let scoutId = query.scoutId;
    const scopedToSelf =
      !caller ||
      !hasPermission(
        caller.permissions ?? [],
        Permission.ScoutingAssignmentsManage,
      );
    if (scopedToSelf) {
      const staffId = caller?.userId
        ? (await new ScoutAccountsRepository(this.db).findByUser(clubId, caller.userId))
            ?.staff_id ?? null
        : null;
      if (!staffId) {
        return { data: [], meta: { total: 0, page, pageSize: limit } };
      }
      scoutId = staffId;
    }

    const { rows, total } = await new ScoutingAssignmentsRepository(this.db).list(
      clubId,
      { status: query.status, scoutId, page, limit },
    );
    return {
      data: rows.map(publicAssignment),
      meta: { total, page, pageSize: limit },
    };
  }

  /**
   * Submitted scouting reports, optionally for one player. Drafts
   * are excluded in SQL; callers without the manage grant only see
   * reports they authored.
   */
  async getScoutingReports(
    clubId: string,
    targetId: string | undefined,
    caller?: ScoutingCaller,
  ) {
    const onlyAuthorId = canManageReports(caller)
      ? undefined
      : (caller?.userId ?? "");
    const rows = targetId
      ? await new ShortlistTargetsRepository(this.db).submittedReports(
          clubId,
          [targetId],
          onlyAuthorId,
        )
      : await this.allSubmittedReports(clubId, onlyAuthorId);
    return { data: rows.map(publicReport) };
  }

  private async allSubmittedReports(clubId: string, onlyAuthorId?: string) {
    const repo = new ScoutingReportsRepository(this.db);
    const pageSize = MAX_TARGETS_PAGE;
    const out = [];
    for (let page = 1; ; page += 1) {
      const { rows } = await repo.list(clubId, {
        status: "submitted",
        viewer: onlyAuthorId === undefined
          ? undefined
          : { userId: onlyAuthorId, canManage: false },
        page,
        limit: pageSize,
      });
      out.push(...rows);
      if (rows.length < pageSize) break;
    }
    // repo rows lack author_name; enrich through the comparison join.
    const ids = out.map((r) => r.id);
    if (ids.length === 0) return [];
    const enriched = await this.db.query<{
      id: string;
      author_name: string | null;
    }>(
      `SELECT r.id, s.full_name AS author_name
       FROM recruit_scouting_reports r
       LEFT JOIN recruit_scout_accounts sa
         ON sa.club_id = r.club_id AND sa.user_id = r.author_id
       LEFT JOIN hr_staff s
         ON s.club_id = sa.club_id AND s.id = sa.staff_id
       WHERE r.club_id = $1 AND r.id = ANY($2::uuid[])`,
      [clubId, ids],
    );
    const names = new Map(enriched.rows.map((r) => [r.id, r.author_name]));
    return out.map((r) => ({
      ...r,
      author_name: names.get(r.id) ?? null,
    }));
  }

  /** Submitted reports for the given players, author-scoped. */
  private async submittedReportsFor(
    clubId: string,
    targetIds: readonly string[],
    caller?: ScoutingCaller,
  ) {
    const onlyAuthorId = canManageReports(caller)
      ? undefined
      : (caller?.userId ?? "");
    return new ShortlistTargetsRepository(this.db).submittedReports(
      clubId,
      targetIds,
      onlyAuthorId,
    );
  }

  /**
   * Report-driven comparison of 2-6 players. Reuses the same
   * buildComparison math as the shortlist compare screen; every
   * figure traces back to a submitted scouting report.
   */
  async comparePlayers(
    clubId: string,
    targetIds: readonly string[],
    caller?: ScoutingCaller,
  ) {
    const ids = [...new Set(targetIds)];
    if (ids.length < 2 || ids.length > MAX_COMPARE_TARGETS) {
      throw invalidInput("Select between 2 and 6 players to compare");
    }

    const targetsRepo = new TargetsRepository(this.db);
    const players = [];
    for (const id of ids) {
      const row = await targetsRepo.findById(clubId, id);
      if (!row) throw targetsNotFound(id);
      players.push(publicTarget(row));
    }

    const reportRows = await this.submittedReportsFor(clubId, ids, caller);
    const comparisonInputs: ComparisonReportInput[] = reportRows.map((r) => ({
      id: r.id,
      targetId: r.target_id,
      authorId: null, // author identity is exposed as scoutName only
      authorName: r.author_name,
      assignmentId: r.assignment_id,
      recommendation: r.recommendation,
      confidence: r.confidence,
      strengths: r.strengths,
      weaknesses: r.weaknesses,
      summary: r.summary,
      submittedAt: iso(r.submitted_at),
      ratings: {
        firstTouch: r.first_touch,
        passing: r.passing,
        dribbling: r.dribbling,
        finishing: r.finishing,
        tacticalUnderstanding: r.tactical_understanding,
        physical: r.physical,
        mental: r.mental,
        positionalSuitability: r.positional_suitability,
        potential: r.potential,
      },
    }));

    const comparison = buildComparison(ids, comparisonInputs);
    const nameById = new Map(players.map((p) => [p.id, p]));

    return {
      ratingKeys: COMPARISON_RATINGS,
      // false => the caller sees only their own reports.
      allScoutsIncluded: canManageReports(caller),
      leaders: comparison.leaders,
      players: comparison.targets.map((t) => ({
        player: nameById.get(t.targetId) ?? null,
        targetId: t.targetId,
        reportCount: t.reportCount,
        overallAverage: t.overallAverage,
        ratings: t.ratings,
        recommendations: t.recommendations,
        conflict: t.conflict,
        conflictReasons: t.conflictReasons,
        reports: t.reports.map((r) => ({
          id: r.id,
          scoutName: r.authorName,
          recommendation: r.recommendation,
          confidence: r.confidence,
          strengths: r.strengths,
          weaknesses: r.weaknesses,
          summary: r.summary,
          submittedAt: r.submittedAt,
          ratings: r.ratings,
        })),
      })),
    };
  }

  /** Counts per recruitment stage plus workload totals. */
  async getPipelineSummary(clubId: string) {
    const [targets, assignments, reports] = await Promise.all([
      this.db.query<{ status: string; count: string }>(
        `SELECT status, COUNT(*)::text AS count
         FROM recruit_targets WHERE club_id = $1 GROUP BY status`,
        [clubId],
      ),
      this.db.query<{ status: string; count: string }>(
        `SELECT status, COUNT(*)::text AS count
         FROM recruit_scouting_assignments WHERE club_id = $1 GROUP BY status`,
        [clubId],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM recruit_scouting_reports
         WHERE club_id = $1 AND status = 'submitted'`,
        [clubId],
      ),
    ]);

    const countBy = (rows: { status: string; count: string }[]) =>
      Object.fromEntries(rows.map((r) => [r.status, Number(r.count)]));

    return {
      targetsByStage: countBy(targets.rows),
      assignmentsByStatus: countBy(assignments.rows),
      submittedReports: Number(reports.rows[0]?.count ?? 0),
    };
  }
}
