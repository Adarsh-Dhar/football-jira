import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { isStaleEvent } from "../../change-impact-engine/services/jira-sync.logic.ts";
import type { JiraIssueState } from "../../change-impact-engine/services/jira-sync.logic.ts";
import { ScoutingAssignmentsRepository, toScoutingAssignments } from "../repositories/scouting-assignments.repository.ts";
import {
  invalidInput,
  scoutingAssignmentsNotFound,
} from "../errors/index.ts";

const ISSUE_KEY = /^[A-Z][A-Z0-9]+-\d+$/;

const day = (value: unknown) =>
  value ? String(value).slice(0, 10) : null;

/**
 * Everything the Jira issue panel and the "Create Jira task" flow
 * need about one scouting assignment, resolved server-side. The
 * scout's Atlassian account id comes from their linked login
 * (recruit_scout_accounts -> platform_forge_user_access) - display
 * names and client-supplied ids are never trusted.
 */
export interface ScoutJiraContext {
  assignmentId: string;
  title: string;
  status: string;
  dueOn: string | null;
  observationNote: string | null;
  jiraIssueKey: string | null;
  jiraStatus: string | null;
  jiraStatusCategory: string | null;
  jiraNeedsReview: boolean;
  jiraSyncedAt: string | null;
  target: {
    id: string;
    name: string;
    position: string | null;
    currentClub: string | null;
    currentLeague: string | null;
    status: string | null;
    profileUrl: string | null;
  } | null;
  scout: { id: string; name: string | null } | null;
  fixture: {
    id: string;
    opponent: string | null;
    kickoffAt: string | null;
  } | null;
  assigneeAccountId: string | null;
  report: {
    id: string;
    title: string | null;
    recommendation: string | null;
    submittedAt: string | null;
  } | null;
}

interface AssignmentJiraRow {
  id: string;
  club_id: string;
  title: string;
  status: string;
  scout_id: string | null;
  target_id: string | null;
  fixture_id: string | null;
  due_on: string | null;
  observation_note: string | null;
  jira_issue_id: string | null;
  jira_issue_key: string | null;
  jira_status: string | null;
  jira_status_category: string | null;
  jira_needs_review: boolean | null;
  jira_event_at: string | Date | null;
  jira_synced_at: string | Date | null;
  target_name?: string | null;
  scout_name?: string | null;
  target_position?: string | null;
  target_current_club?: string | null;
  target_current_league?: string | null;
  target_status?: string | null;
  target_profile_url?: string | null;
  fixture_opponent?: string | null;
  fixture_kickoff_at?: string | Date | null;
}

const iso = (value: string | Date | null | undefined) =>
  value === null || value === undefined
    ? null
    : value instanceof Date
      ? value.toISOString()
      : String(value);

const CONTEXT_SELECT = `
  SELECT a.id, a.club_id, a.title, a.status, a.scout_id, a.target_id,
         a.fixture_id, a.due_on, a.observation_note,
         a.jira_issue_id, a.jira_issue_key, a.jira_status,
         a.jira_status_category, a.jira_needs_review,
         a.jira_event_at, a.jira_synced_at,
         t.title AS target_name, t.position AS target_position,
         t.current_club AS target_current_club,
         t.current_league AS target_current_league,
         t.status AS target_status, t.profile_url AS target_profile_url,
         s.full_name AS scout_name,
         f.opponent AS fixture_opponent, f.kickoff_at AS fixture_kickoff_at
    FROM recruit_scouting_assignments a
    LEFT JOIN recruit_targets t
           ON t.club_id = a.club_id AND t.id = a.target_id
    LEFT JOIN hr_staff s
           ON s.club_id = a.club_id AND s.id = a.scout_id
    LEFT JOIN fixt_fixtures f
           ON f.club_id = a.club_id AND f.id = a.fixture_id`;

export class ScoutingJiraService {
  private readonly repo: ScoutingAssignmentsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ScoutingAssignmentsRepository(db);
  }

  /**
   * Applies canonical Jira state to the scouting assignment linked
   * to `state.key`. Idempotent and safe against out-of-order Forge
   * events. Returns false when no assignment in this club carries
   * the key.
   *
   * Unlike the old action-plan sync, Jira "Done" NEVER completes
   * the assignment: completion requires a submitted scouting
   * report. Done only flags the assignment for review.
   */
  async applyIssueState(
    clubId: string,
    state: JiraIssueState,
  ): Promise<boolean> {
    const found = await this.db.query<{
      id: string;
      status: string;
      jira_event_at: string | Date | null;
    }>(
      `SELECT id, status, jira_event_at
         FROM recruit_scouting_assignments
        WHERE club_id = $1 AND jira_issue_key = $2`,
      [clubId, state.key],
    );
    const assignment = found.rows[0];
    if (!assignment) return false;

    // Out-of-order / replayed-late event: matched, but nothing to apply.
    const storedAt = assignment.jira_event_at
      ? new Date(assignment.jira_event_at).getTime()
      : null;
    if (isStaleEvent(storedAt, state.eventAt)) return true;

    const sets: string[] = [];
    const params: unknown[] = [clubId, assignment.id];
    const set = (col: string, v: unknown) => {
      params.push(v);
      sets.push(`${col} = $${params.length}`);
    };

    if (state.deleted) {
      // The issue is gone: flag for review, keep the stored link.
      set("jira_needs_review", true);
    } else {
      if (state.id) set("jira_issue_id", state.id);
      if (state.statusName !== undefined) set("jira_status", state.statusName);
      if (state.statusCategory) {
        set("jira_status_category", state.statusCategory);
      }
      if (state.assigneeAccountId !== undefined) {
        set("jira_assignee_account_id", state.assigneeAccountId);
      }
      if (state.dueOn !== undefined) set("jira_due_on", state.dueOn);

      // Jira Done means "the task was actioned in Jira" - it does
      // NOT close the scouting assignment, because completion must
      // come from a submitted report. Flag it for a human instead.
      // An assignment already completed whose issue moved back out
      // of Done is also flagged: someone should reconcile the two.
      const category = state.statusCategory;
      const reopenedAfterCompletion =
        assignment.status === "completed" &&
        category !== undefined &&
        category !== "done";
      set("jira_needs_review", category === "done" || reopenedAfterCompletion);
    }

    set("jira_event_at", new Date(state.eventAt ?? Date.now()).toISOString());
    set("jira_synced_at", new Date().toISOString());
    set("updated_at", new Date().toISOString());

    await this.db.query(
      `UPDATE recruit_scouting_assignments SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2`,
      params,
    );
    return true;
  }

  /**
   * Context for the Jira issue panel: only the linked assignment's
   * data. Returns null when no assignment carries the issue key.
   */
  async contextForIssue(
    clubId: string,
    issueKey: string,
  ): Promise<ScoutJiraContext | null> {
    const r = await this.db.query<AssignmentJiraRow>(
      `${CONTEXT_SELECT}
        WHERE a.club_id = $1 AND a.jira_issue_key = $2
        LIMIT 1`,
      [clubId, issueKey],
    );
    const row = r.rows[0];
    if (!row) return null;
    return this.toContext(row);
  }

  /**
   * Context for the "Create Jira task" flow on one assignment,
   * including the scout's resolved Atlassian account id. Callers
   * must have already authorised read access to the assignment.
   */
  async contextForAssignment(
    clubId: string,
    assignmentId: string,
  ): Promise<ScoutJiraContext> {
    const r = await this.db.query<AssignmentJiraRow>(
      `${CONTEXT_SELECT}
        WHERE a.club_id = $1 AND a.id = $2
        LIMIT 1`,
      [clubId, assignmentId],
    );
    const row = r.rows[0];
    if (!row) throw scoutingAssignmentsNotFound(assignmentId);
    return this.toContext(row);
  }

  /**
   * Resolves the Atlassian account id of the scout assigned to a
   * scouting assignment, via their linked login. Returns null when
   * the scout has no linked account or no Atlassian id is known -
   * the caller then creates the Jira issue unassigned.
   */
  async resolveScoutAccountId(
    clubId: string,
    staffId: string | null,
  ): Promise<string | null> {
    if (!staffId) return null;
    const r = await this.db.query<{ atlassian_account_id: string | null }>(
      `SELECT u.atlassian_account_id
         FROM recruit_scout_accounts a
         JOIN platform_forge_user_access u
           ON u.internal_user_id = a.user_id
          AND u.club_ref = a.club_id
          AND u.is_active
        WHERE a.club_id = $1 AND a.staff_id = $2
        ORDER BY u.updated_at DESC
        LIMIT 1`,
      [clubId, staffId],
    );
    return r.rows[0]?.atlassian_account_id ?? null;
  }

  /**
   * Stores the Jira issue link created client-side (the Forge
   * frontend creates the issue as the signed-in user via
   * requestJira). Idempotent for the same key; rejects a key that
   * is already linked to a different assignment in this club.
   */
  async linkIssue(
    clubId: string,
    assignmentId: string,
    issueKey: string,
    issueId?: string,
  ) {
    const key = String(issueKey || "").trim();
    if (!ISSUE_KEY.test(key)) {
      throw invalidInput("A valid Jira issue key (e.g. PROJ-123) is required");
    }

    const existing = await this.repo.findById(clubId, assignmentId);
    if (!existing) throw scoutingAssignmentsNotFound(assignmentId);

    if (existing.jira_issue_key === key) {
      // Already linked - return the record unchanged (idempotent).
      return toScoutingAssignments(existing);
    }

    const clash = await this.db.query<{ id: string }>(
      `SELECT id FROM recruit_scouting_assignments
        WHERE club_id = $1 AND jira_issue_key = $2 AND id <> $3
        LIMIT 1`,
      [clubId, key, assignmentId],
    );
    if (clash.rows[0]) {
      throw invalidInput(
        `Jira issue ${key} is already linked to another scouting assignment`,
      );
    }

    const row = await this.repo.update(clubId, assignmentId, {
      jiraIssueKey: key,
      jiraIssueId: issueId ?? null,
      jiraSyncedAt: new Date().toISOString(),
    });
    if (!row) throw scoutingAssignmentsNotFound(assignmentId);
    return toScoutingAssignments(row);
  }

  private async toContext(row: AssignmentJiraRow): Promise<ScoutJiraContext> {
    const report = await this.latestReport(row.club_id, row.id);
    const assigneeAccountId = row.scout_id
      ? await this.resolveScoutAccountId(row.club_id, row.scout_id)
      : null;

    return {
      assignmentId: row.id,
      title: row.title,
      status: row.status,
      dueOn: day(row.due_on),
      observationNote: row.observation_note ?? null,
      jiraIssueKey: row.jira_issue_key ?? null,
      jiraStatus: row.jira_status ?? null,
      jiraStatusCategory: row.jira_status_category ?? null,
      jiraNeedsReview: Boolean(row.jira_needs_review),
      jiraSyncedAt: iso(row.jira_synced_at),
      target: row.target_id
        ? {
            id: row.target_id,
            name: row.target_name ?? "Player",
            position: row.target_position ?? null,
            currentClub: row.target_current_club ?? null,
            currentLeague: row.target_current_league ?? null,
            status: row.target_status ?? null,
            profileUrl: row.target_profile_url ?? null,
          }
        : null,
      scout: row.scout_id
        ? { id: row.scout_id, name: row.scout_name ?? null }
        : null,
      fixture: row.fixture_id
        ? {
            id: row.fixture_id,
            opponent: row.fixture_opponent ?? null,
            kickoffAt: iso(row.fixture_kickoff_at),
          }
        : null,
      assigneeAccountId,
      report,
    };
  }

  /** Latest submitted scouting report for the assignment, if any. */
  private async latestReport(
    clubId: string,
    assignmentId: string,
  ): Promise<ScoutJiraContext["report"]> {
    const r = await this.db.query<{
      id: string;
      title: string | null;
      recommendation: string | null;
      submitted_at: string | Date | null;
    }>(
      `SELECT id, title, recommendation, submitted_at
         FROM recruit_scouting_reports
        WHERE club_id = $1 AND assignment_id = $2
          AND status = 'submitted'
        ORDER BY submitted_at DESC NULLS LAST, created_at DESC
        LIMIT 1`,
      [clubId, assignmentId],
    );
    const row = r.rows[0];
    if (!row) return null;
    return {
      id: row.id,
      title: row.title ?? null,
      recommendation: row.recommendation ?? null,
      submittedAt: iso(row.submitted_at),
    };
  }
}

export async function getScoutingJiraService(): Promise<ScoutingJiraService> {
  return new ScoutingJiraService(await getDatabaseClient());
}
