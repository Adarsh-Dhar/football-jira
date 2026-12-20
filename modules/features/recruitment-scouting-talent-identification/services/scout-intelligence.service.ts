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
import {
  ShortlistTargetsRepository,
  type ShortlistTargetRow,
} from "../repositories/shortlist-targets.repository.ts";
import { ScoutAccountsRepository } from "../repositories/scout-accounts.repository.ts";
import {
  ShortlistsRepository,
  type ShortlistsRow,
} from "../repositories/shortlists.repository.ts";
import { invalidInput, shortlistsNotFound, targetsNotFound } from "../errors/index.ts";
import { ExternalPlayerDataRepository, toStatisticsSnapshot } from "../repositories/external-player-data.repository.ts";
import { ScoutVideosRepository } from "../repositories/scout-videos.repository.ts";
import { ScoutObservationsService } from "./scout-observations.service.ts";
import { ScoutVideosService } from "./scout-videos.service.ts";
import { ExternalPlayerDataService } from "./external-player-data.service.ts";
import {
  COMPARISON_RATINGS,
  POSITION_GROUPS,
  SHORTLISTS_STATUSES,
  buildComparison,
  normalizePosition,
  positionGroup,
  requirementGroup,
  type PositionGroup,
} from "../utils/index.ts";
import type { ComparisonReportInput } from "../utils/index.ts";
import type { ScoutingCaller } from "./scouting-assignments.service.ts";

const MAX_TARGETS_PAGE = 100;
const MAX_COMPARE_TARGETS = 6;
const POSITION_CANDIDATE_SCAN_LIMIT = 500;
const POSITION_CANDIDATE_IDS_PER_GROUP = 10;
const POSITION_RAW_POSITIONS_PER_GROUP = 8;
const POSITIONAL_TARGET_STATUSES = [
  "discovered",
  "monitoring",
  "shortlisted",
] as const;
const POSITION_TARGET_STATUS_RANK: Record<string, number> = {
  shortlisted: 0,
  monitoring: 1,
  discovered: 2,
};

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

function isoDate(value: string | Date | null | undefined): string | null {
  const text = iso(value);
  return text === null ? null : text.slice(0, 10);
}

// Squad-plan position/notes schemas allow very long free text; the
// intelligence read clips them so a plan cannot flood the agent
// context with a 10k-character blob.
function clipText(
  value: string | null | undefined,
  max: number,
): string | null {
  const text = value?.trim();
  if (!text) return null;
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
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
  template_position_key?: string | null;
  template_version?: number | null;
  weighted_score?: number | string | null;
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
    templatePositionKey: row.template_position_key ?? null,
    templateVersion: row.template_version ?? null,
    weightedScore:
      row.weighted_score === null || row.weighted_score === undefined
        ? null
        : Number(row.weighted_score),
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

function publicShortlist(row: ShortlistsRow) {
  return {
    id: row.id,
    title: row.title,
    position: row.position ?? null,
    requirements: row.requirements ?? null,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

function publicShortlistMember(row: ShortlistTargetRow) {
  return {
    membershipId: row.id,
    targetId: row.target_id,
    name: row.player_name ?? row.target_title ?? null,
    position: row.position ?? null,
    currentClub: row.current_club ?? null,
    currentLeague: row.current_league ?? null,
    nationality: row.nationality ?? null,
    dateOfBirth: iso(row.date_of_birth),
    preferredFoot: row.preferred_foot ?? null,
    heightCm: row.height_cm ?? null,
    stage: row.target_status ?? null,
    note: row.note ?? null,
    addedAt: iso(row.created_at),
  };
}

interface SquadPlanRequirementRow {
  id: string;
  title: string;
  position: string | null;
  notes: string | null;
  season_id: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

interface PositionCountRow {
  position: string | null;
  count: string;
}

interface TargetPositionStatusCountRow {
  position: string | null;
  status: string;
  count: string;
}

interface TargetCandidateRow {
  id: string;
  position: string | null;
  status: string;
  created_at: string | Date;
}

function publicPositionRequirement(row: SquadPlanRequirementRow) {
  const position = clipText(row.position, 200);
  return {
    id: row.id,
    title: clipText(row.title, 200) ?? "Squad plan",
    position,
    positionKey: normalizePosition(position),
    group: requirementGroup(position),
    notes: clipText(row.notes, 500),
    seasonId: row.season_id ?? null,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

type PositionBucket = {
  active: number;
  discovered: number;
  monitoring: number;
  shortlisted: number;
};

function emptyPositionBucket(): PositionBucket {
  return { active: 0, discovered: 0, monitoring: 0, shortlisted: 0 };
}

function bucketFor<K>(map: Map<K, PositionBucket>, key: K): PositionBucket {
  let bucket = map.get(key);
  if (!bucket) {
    bucket = emptyPositionBucket();
    map.set(key, bucket);
  }
  return bucket;
}

function addRawCount(
  map: Map<PositionGroup, Map<string, number>>,
  group: PositionGroup,
  positionKey: string,
  amount: number,
) {
  let inner = map.get(group);
  if (!inner) {
    inner = new Map<string, number>();
    map.set(group, inner);
  }
  inner.set(positionKey, (inner.get(positionKey) ?? 0) + amount);
}

function topRawCounts(
  map: Map<PositionGroup, Map<string, number>> | undefined,
  group: PositionGroup,
) {
  const inner = map?.get(group);
  if (!inner) return [];
  return [...inner.entries()]
    .map(([position, count]) => ({
      position: position || "(unspecified)",
      count,
    }))
    .sort(
      (a, b) =>
        b.count - a.count || a.position.localeCompare(b.position),
    )
    .slice(0, POSITION_RAW_POSITIONS_PER_GROUP);
}

function positionalCoverageStatus(input: {
  requirements: number;
  squadDepth: number;
  activeTargets: number;
  shortlistedTargets: number;
  openShortlists: number;
}) {
  if (
    input.requirements === 0 &&
    input.openShortlists === 0 &&
    input.activeTargets === 0 &&
    input.shortlistedTargets === 0
  ) {
    return input.squadDepth > 0 ? "squad_only" : "no_data";
  }
  if (input.activeTargets === 0 && input.shortlistedTargets === 0) {
    return "gap";
  }
  if (input.shortlistedTargets === 0) return "thin_pipeline";
  return "covered";
}

// ----------------------------------------------------------------- API --

export interface ScoutIntelligenceListTargetsQuery {
  search?: string;
  position?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface ScoutIntelligenceShortlistQuery {
  shortlistId?: string;
  search?: string;
  position?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface ScoutIntelligencePositionalQuery {
  position?: string;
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

    // Attach the immutable attribute-rating snapshots so template
    // comparisons trace back to the same evidence as the legacy
    // nine-rating comparison.
    const reportIds = reportRows.map((r) => r.id);
    const attributeRows = reportIds.length
      ? await new ScoutingReportsRepository(this.db).listAttributeRatings(
          clubId,
          reportIds,
        )
      : [];
    const attributesByReport = new Map<
      string,
      {
        key: string;
        name: string;
        category: string;
        weight: number;
        rating: number;
        comment: string | null;
      }[]
    >();
    for (const row of attributeRows) {
      const list = attributesByReport.get(row.report_id) ?? [];
      list.push({
        key: row.attribute_key,
        name: row.attribute_name,
        category: row.category,
        weight: Number(row.weight),
        rating: row.rating,
        comment: row.comment,
      });
      attributesByReport.set(row.report_id, list);
    }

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
      templateId: r.template_id ?? null,
      templateVersion: r.template_version ?? null,
      templatePositionKey: r.template_position_key ?? null,
      weightedScore:
        r.weighted_score === null || r.weighted_score === undefined
          ? null
          : Number(r.weighted_score),
      attributeRatings: attributesByReport.get(r.id) ?? [],
    }));

    const comparison = buildComparison(ids, comparisonInputs);
    const nameById = new Map(players.map((p) => [p.id, p]));

    return {
      ratingKeys: COMPARISON_RATINGS,
      mixedTemplates: comparison.mixedTemplates,
      templateWarnings: comparison.templateWarnings,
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
        template: t.template,
        templateWarning: t.templateWarning,
        weightedScore: t.weightedScore,
        attributes: t.attributes,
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

  /**
   * Shortlist membership for the Scout Intelligence agent. With a
   * shortlistId (or a search that resolves to exactly one shortlist)
   * the response includes the member target IDs and display fields the
   * agent needs before calling compare-players. Otherwise it returns
   * matching shortlist summaries so the agent can ask which one was
   * meant. Read-only and allow-listed like every other intelligence
   * read.
   */
  async getScoutShortlist(
    clubId: string,
    query: ScoutIntelligenceShortlistQuery,
  ) {
    const shortlists = new ShortlistsRepository(this.db);
    const members = new ShortlistTargetsRepository(this.db);

    if (query.shortlistId) {
      const row = await shortlists.findById(clubId, query.shortlistId);
      if (!row) throw shortlistsNotFound(query.shortlistId);
      const memberRows = await members.listMembers(clubId, row.id);
      return {
        data: {
          shortlist: publicShortlist(row),
          matches: [
            { ...publicShortlist(row), memberCount: memberRows.length },
          ],
          members: memberRows.map(publicShortlistMember),
        },
        meta: { total: 1, page: 1, pageSize: 1 },
      };
    }

    if (query.status && !SHORTLISTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown shortlists status: ${query.status}`);
    }

    const page = query.page ?? 1;
    const limit = Math.min(query.pageSize ?? 25, MAX_TARGETS_PAGE);
    const { rows, total } = await shortlists.list(clubId, {
      status: query.status,
      position: query.position,
      search: query.search,
      page,
      limit,
    });

    const detailRow = query.search && total === 1 ? rows[0] : undefined;
    const detailMembers = detailRow
      ? await members.listMembers(clubId, detailRow.id)
      : [];
    const counts = await members.memberCounts(
      clubId,
      rows.map((row) => row.id),
    );
    const countById = new Map(
      counts.map((row) => [row.shortlist_id, Number(row.count)]),
    );
    const matches = rows.map((row) => ({
      ...publicShortlist(row),
      memberCount:
        row.id === detailRow?.id
          ? detailMembers.length
          : (countById.get(row.id) ?? 0),
    }));

    if (!detailRow) {
      return {
        data: { shortlist: null, matches, members: [] },
        meta: { total, page, pageSize: limit },
      };
    }

    return {
      data: {
        shortlist: publicShortlist(detailRow),
        matches,
        members: detailMembers.map(publicShortlistMember),
      },
      meta: { total, page, pageSize: limit },
    };
  }

  /**
   * Positional recruitment analysis. Approved season squad plans are
   * the club's positional requirements; squad_players supply current
   * depth, recruit_targets supply pipeline coverage and open
   * shortlists supply active recruitment focus. Everything is
   * aggregated by the same broad position groups as the Squad depth
   * chart so free-text positions compare consistently. Read-only and
   * allow-listed like every other intelligence read.
   */
  async getPositionalAnalysis(
    clubId: string,
    query: ScoutIntelligencePositionalQuery = {},
  ) {
    const activeTargetStatusSql = POSITIONAL_TARGET_STATUSES.map(
      (status) => `'${status}'`,
    ).join(", ");
    const [
      requirementsResult,
      squadResult,
      targetCountsResult,
      candidatesResult,
      shortlistPage,
    ] = await Promise.all([
      this.db.query<SquadPlanRequirementRow>(
        `SELECT id, title, position, notes, season_id, status,
                created_at, updated_at
         FROM season_squad_plans
         WHERE club_id = $1 AND status = 'approved'
         ORDER BY created_at DESC
         LIMIT 200`,
        [clubId],
      ),
      this.db.query<PositionCountRow>(
        `SELECT position, COUNT(*)::text AS count
         FROM squad_players
         WHERE club_id = $1 AND status = 'active'
         GROUP BY position`,
        [clubId],
      ),
      this.db.query<TargetPositionStatusCountRow>(
        `SELECT position, status, COUNT(*)::text AS count
         FROM recruit_targets
         WHERE club_id = $1
           AND status IN (${activeTargetStatusSql})
         GROUP BY position, status`,
        [clubId],
      ),
      this.db.query<TargetCandidateRow>(
        `SELECT id, position, status, created_at
         FROM recruit_targets
         WHERE club_id = $1
           AND status IN (${activeTargetStatusSql})
         ORDER BY created_at DESC
         LIMIT ${POSITION_CANDIDATE_SCAN_LIMIT}`,
        [clubId],
      ),
      new ShortlistsRepository(this.db).list(clubId, {
        status: "open",
        page: 1,
        limit: MAX_TARGETS_PAGE,
      }),
    ]);

    const openShortlists = shortlistPage.rows;
    const memberCounts = await new ShortlistTargetsRepository(this.db).memberCounts(
      clubId,
      openShortlists.map((row) => row.id),
    );
    const memberCountByShortlist = new Map(
      memberCounts.map((row) => [row.shortlist_id, Number(row.count)]),
    );

    const requirements = requirementsResult.rows.map(publicPositionRequirement);
    const groupRequirementCounts = new Map<PositionGroup, number>();
    for (const requirement of requirements) {
      if (requirement.group) {
        groupRequirementCounts.set(
          requirement.group,
          (groupRequirementCounts.get(requirement.group) ?? 0) + 1,
        );
      }
    }

    const squadByGroup = new Map<PositionGroup, number>();
    const squadPositionCounts = new Map<string, number>();
    const squadRawByGroup = new Map<PositionGroup, Map<string, number>>();
    for (const row of squadResult.rows) {
      const count = Number(row.count) || 0;
      if (count === 0) continue;
      const positionKey = normalizePosition(row.position) ?? "";
      const group = positionGroup(row.position);
      squadByGroup.set(group, (squadByGroup.get(group) ?? 0) + count);
      squadPositionCounts.set(
        positionKey,
        (squadPositionCounts.get(positionKey) ?? 0) + count,
      );
      addRawCount(squadRawByGroup, group, positionKey, count);
    }

    const targetByGroup = new Map<PositionGroup, PositionBucket>();
    const targetPositionCounts = new Map<string, PositionBucket>();
    const targetRawByGroup = new Map<PositionGroup, Map<string, number>>();
    for (const row of targetCountsResult.rows) {
      const count = Number(row.count) || 0;
      if (count === 0) continue;
      const positionKey = normalizePosition(row.position) ?? "";
      const group = positionGroup(row.position);
      const groupBucket = bucketFor(targetByGroup, group);
      const positionBucket = bucketFor(targetPositionCounts, positionKey);
      groupBucket.active += count;
      positionBucket.active += count;
      addRawCount(targetRawByGroup, group, positionKey, count);
      if (row.status === "discovered") {
        groupBucket.discovered += count;
        positionBucket.discovered += count;
      } else if (row.status === "monitoring") {
        groupBucket.monitoring += count;
        positionBucket.monitoring += count;
      } else if (row.status === "shortlisted") {
        groupBucket.shortlisted += count;
        positionBucket.shortlisted += count;
      }
    }

    const candidatesByGroup = new Map<PositionGroup, TargetCandidateRow[]>();
    for (const row of candidatesResult.rows) {
      const group = positionGroup(row.position);
      const list = candidatesByGroup.get(group) ?? [];
      list.push(row);
      candidatesByGroup.set(group, list);
    }
    const candidateIdsByGroup = new Map<PositionGroup, string[]>();
    for (const [group, rows] of candidatesByGroup) {
      const sorted = [...rows].sort((a, b) => {
        const rank =
          (POSITION_TARGET_STATUS_RANK[a.status] ?? 99) -
          (POSITION_TARGET_STATUS_RANK[b.status] ?? 99);
        if (rank !== 0) return rank;
        return String(b.created_at).localeCompare(String(a.created_at));
      });
      candidateIdsByGroup.set(
        group,
        sorted.slice(0, POSITION_CANDIDATE_IDS_PER_GROUP).map((row) => row.id),
      );
    }

    const shortlistByGroup = new Map<
      PositionGroup,
      { count: number; ids: string[]; memberTotal: number }
    >();
    const shortlistPositionCounts = new Map<string, number>();
    const shortlistRawByGroup = new Map<PositionGroup, Map<string, number>>();
    for (const row of openShortlists) {
      const group = positionGroup(row.position);
      const positionKey = normalizePosition(row.position) ?? "";
      let bucket = shortlistByGroup.get(group);
      if (!bucket) {
        bucket = { count: 0, ids: [], memberTotal: 0 };
        shortlistByGroup.set(group, bucket);
      }
      bucket.count += 1;
      bucket.ids.push(row.id);
      bucket.memberTotal += memberCountByShortlist.get(row.id) ?? 0;
      shortlistPositionCounts.set(
        positionKey,
        (shortlistPositionCounts.get(positionKey) ?? 0) + 1,
      );
      addRawCount(shortlistRawByGroup, group, positionKey, 1);
    }

    const coverageGroups = new Set<PositionGroup>([
      ...squadByGroup.keys(),
      ...targetByGroup.keys(),
      ...shortlistByGroup.keys(),
      ...groupRequirementCounts.keys(),
    ]);
    const focusPosition = normalizePosition(query.position);
    const focusGroup = query.position ? positionGroup(query.position) : null;

    const groupOrder = new Map<PositionGroup, number>(
      POSITION_GROUPS.map(
        (group, index): [PositionGroup, number] => [group, index],
      ),
    );
    const coverage = [...coverageGroups]
      .filter((group) => !focusGroup || group === focusGroup)
      .sort(
        (a, b) => (groupOrder.get(a) ?? 99) - (groupOrder.get(b) ?? 99),
      )
      .map((group) => {
        const requirementCount = groupRequirementCounts.get(group) ?? 0;
        const squadDepth = squadByGroup.get(group) ?? 0;
        const targets = targetByGroup.get(group) ?? emptyPositionBucket();
        const shortlists = shortlistByGroup.get(group) ?? {
          count: 0,
          ids: [],
          memberTotal: 0,
        };
        const entry = {
          group,
          requirements: requirementCount,
          squadDepth,
          activeTargets: targets.active,
          discoveredTargets: targets.discovered,
          monitoringTargets: targets.monitoring,
          shortlistedTargets: targets.shortlisted,
          openShortlists: shortlists.count,
          shortlistMemberCount: shortlists.memberTotal,
          shortlistIds: shortlists.ids.slice(0, POSITION_CANDIDATE_IDS_PER_GROUP),
          candidateTargetIds: candidateIdsByGroup.get(group) ?? [],
          positions: {
            squad: topRawCounts(squadRawByGroup, group),
            targets: topRawCounts(targetRawByGroup, group),
            shortlists: topRawCounts(shortlistRawByGroup, group),
          },
        };
        return {
          ...entry,
          status: positionalCoverageStatus({
            requirements: entry.requirements,
            squadDepth: entry.squadDepth,
            activeTargets: entry.activeTargets,
            shortlistedTargets: entry.shortlistedTargets,
            openShortlists: entry.openShortlists,
          }),
        };
      });

    const sum = (values: Iterable<number>) =>
      [...values].reduce((total, value) => total + value, 0);

    return {
      requirements,
      coverage,
      focus: focusPosition
        ? {
            position: focusPosition,
            group: focusGroup,
            squadDepth: squadPositionCounts.get(focusPosition) ?? 0,
            activeTargets:
              targetPositionCounts.get(focusPosition)?.active ?? 0,
            shortlistedTargets:
              targetPositionCounts.get(focusPosition)?.shortlisted ?? 0,
            openShortlists: shortlistPositionCounts.get(focusPosition) ?? 0,
          }
        : null,
      summary: {
        approvedRequirements: requirements.length,
        positionRequirements: groupRequirementCounts.size
          ? sum(groupRequirementCounts.values())
          : 0,
        generalRequirements: requirements.filter(
          (requirement) => requirement.group === null,
        ).length,
        activeSquadPlayers: sum(squadByGroup.values()),
        activeTargets: sum(
          [...targetByGroup.values()].map((bucket) => bucket.active),
        ),
        shortlistedTargets: sum(
          [...targetByGroup.values()].map((bucket) => bucket.shortlisted),
        ),
        openShortlists: openShortlists.length,
        shortlistMembers: sum(memberCountByShortlist.values()),
      },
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

  // ------------------------------------------- SCOUT DESK v27 --

  /**
   * External provider statistics plus GPS performance summaries
   * for one recruit target. Provider stats keep their source,
   * competition, season and fetch timestamp so the agent can never
   * present them as scout ratings. When no provider is configured
   * the response says so explicitly instead of inventing data.
   */
  async getPlayerStatistics(
    clubId: string,
    targetId: string,
    caller?: ScoutingCaller,
  ) {
    const target = await new TargetsRepository(this.db).findById(
      clubId,
      targetId,
    );
    if (!target) throw targetsNotFound(targetId);

    // --- external provider statistics -------------------------
    const link = await new ExternalPlayerDataRepository(this.db).findLinkByTarget(
      clubId,
      targetId,
    );
    let providerStatistics: unknown[] = [];
    let providerConfigured = false;
    let providerName: string | undefined;
    if (link) {
      providerName = link.provider;
      try {
        const service = new ExternalPlayerDataService(this.db);
        providerStatistics = await service.getStatistics(
          clubId,
          link.provider_player_id,
        );
        providerConfigured = service.providerStatus
          ? (await service.providerStatus()).configured
          : true;
      } catch {
        // Provider unavailable or upstream failure: report the
        // state explicitly; cached snapshots remain visible below.
        providerStatistics = [];
      }
      if (!providerConfigured) {
        // Fall back to whatever snapshots are already cached.
        const snapshots = await new ExternalPlayerDataRepository(
          this.db,
        ).findStatisticsSnapshot(
          clubId,
          link.provider,
          link.provider_player_id,
        );
        providerStatistics = snapshots.map(toStatisticsSnapshot);
      }
    }

    // --- GPS / sports-science performance ----------------------
    // Observations attach to the recruit target directly (new
    // imports) or to the linked squad player (converted targets).
    const playerId = target.squad_player_id ?? null;
    const gps = await this.db.query<{
      metric_key: string;
      metric_unit: string | null;
      metric_value: number;
      session_date: string | Date;
      sessions: string;
    }>(
      `SELECT metric_key, metric_unit,
              (ARRAY_AGG(metric_value ORDER BY session_date DESC))[1]
                AS metric_value,
              MAX(session_date) AS session_date,
              COUNT(DISTINCT COALESCE(external_session_id::text, id::text))
                AS sessions
       FROM perf_metric_observations
       WHERE club_id = $1
         AND (target_id = $2 OR ($3::uuid IS NOT NULL AND player_id = $3))
       GROUP BY metric_key, metric_unit
       ORDER BY metric_key`,
      [clubId, targetId, playerId],
    );

    return {
      target: publicTarget(target),
      externalProvider: providerName ?? null,
      providerConfigured,
      providerStatistics,
      gpsPerformance: {
        subject: playerId ? "squad_player" : "recruitment_target",
        metrics: gps.rows.map((r) => ({
          metricKey: r.metric_key,
          metricUnit: r.metric_unit ?? undefined,
          latestValue: Number(r.metric_value),
          latestSessionDate: iso(r.session_date),
          sessionCount: Number(r.sessions),
        })),
        note: gps.rows.length === 0
          ? "No GPS measurements imported for this player yet"
          : undefined,
      },
    };
  }

  /**
   * Timestamped video observations for one target. Visibility
   * follows the same rules as the Observations screen: reviewers
   * see the department, scouts see their own entries.
   */
  async getPlayerObservations(
    clubId: string,
    targetId: string,
    caller?: ScoutingCaller,
  ) {
    const target = await new TargetsRepository(this.db).findById(
      clubId,
      targetId,
    );
    if (!target) throw targetsNotFound(targetId);
    const result = await new ScoutObservationsService(this.db).listForTarget(
      clubId,
      targetId,
      caller,
    );
    return {
      target: publicTarget(target),
      videos: result.videos,
      observations: result.observations,
    };
  }

  /**
   * Video library entries for one target. External watch URLs are
   * deliberately NOT returned - the agent gets metadata and
   * timestamp references only, never unrestricted access links.
   */
  async getPlayerVideos(
    clubId: string,
    targetId: string,
    caller?: ScoutingCaller,
  ) {
    const target = await new TargetsRepository(this.db).findById(
      clubId,
      targetId,
    );
    if (!target) throw targetsNotFound(targetId);

    const videos = await new ScoutVideosService(this.db).list(clubId, {
      targetId,
      page: 1,
      pageSize: MAX_TARGETS_PAGE,
    });
    const clips = await new ScoutVideosRepository(this.db).listClips(
      clubId,
      { targetId, page: 1, limit: 200 },
    );

    return {
      target: publicTarget(target),
      videos: videos.data.map((v) => ({
        id: v.id,
        title: v.title,
        videoSource: v.videoSource,
        provider: v.provider ?? null,
        providerFileId: v.providerFileId ?? null,
        fixtureRef: v.fixtureRef ?? null,
        opponent: v.opponent ?? null,
        competition: v.competition ?? null,
        matchDate: v.matchDate ?? null,
        durationMs: v.durationMs ?? null,
        createdAt: v.createdAt ?? null,
      })),
      clips: clips.rows.map((c) => ({
        id: c.id,
        videoId: c.video_id,
        targetId: c.target_id ?? null,
        startMs: c.start_ms,
        endMs: c.end_ms,
        title: c.title,
        eventCategory: c.event_category ?? null,
      })),
    };
  }
}
