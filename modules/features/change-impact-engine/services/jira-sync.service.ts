import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import { actionPlanNotFound } from "../errors/index.ts";
import { HttpError } from "../errors/app-error.ts";
import {
  isStaleEvent,
  planJiraPatch,
  type JiraIssueState,
} from "./jira-sync.logic.ts";

export interface JiraLinkContext {
  actionPlanId: string;
  title: string;
  status: string;
  departmentKey: string | null;
  dueOn: string | null;
  jiraIssueKey: string;
  jiraStatus: string | null;
  jiraAssigneeAccountId: string | null;
  jiraNeedsReview: boolean;
  changeEventId: string;
  changeTitle: string;
  changeType: string;
  fixtureId: string | null;
  details: Record<string, unknown>;
  coordinationKey: string | null;
  siblings: Array<{
    jiraIssueKey: string;
    title: string;
    departmentKey: string | null;
    status: string;
    jiraStatus: string | null;
  }>;
}

const day = (v: unknown) => (v ? String(v).slice(0, 10) : null);

export class JiraSyncService {
  constructor(private readonly db: SqlClient) {}

  /**
   * Applies canonical Jira state to the plan linked to `state.key`.
   * Idempotent: replaying the same state changes nothing. Must run
   * inside runWithClubContext(clubId). Returns false when no plan in
   * this club carries the key.
   */
  async applyIssueState(
    clubId: string,
    state: JiraIssueState,
  ): Promise<boolean> {
    const found = await this.db.query<{
      id: string; status: string; jira_issue_id: string | null;
      jira_event_at: string | Date | null;
    }>(
      `SELECT id, status, jira_issue_id, jira_event_at
         FROM impact_action_plans
        WHERE club_id = $1 AND jira_issue_key = $2`,
      [clubId, state.key],
    );
    const plan = found.rows[0];
    if (!plan) return false;

    // Out-of-order / replayed-late event: matched, but nothing to apply.
    const storedAt = plan.jira_event_at
      ? new Date(plan.jira_event_at).getTime()
      : null;
    if (isStaleEvent(storedAt, state.eventAt)) return true;

    const p = planJiraPatch(plan, state);
    const sets: string[] = [];
    const params: unknown[] = [clubId, plan.id];
    const set = (col: string, v: unknown) => {
      params.push(v);
      sets.push(`${col} = $${params.length}`);
    };
    if (p.jiraIssueId !== undefined) set("jira_issue_id", p.jiraIssueId);
    if (p.jiraStatus !== undefined) set("jira_status", p.jiraStatus);
    if (p.jiraStatusCategory !== undefined) set("jira_status_category", p.jiraStatusCategory);
    if (p.jiraAssigneeAccountId !== undefined) set("jira_assignee_account_id", p.jiraAssigneeAccountId);
    if (p.jiraDueOn !== undefined) set("jira_due_on", p.jiraDueOn);
    if (p.needsReview !== undefined) set("jira_needs_review", p.needsReview);
    if (p.planStatus !== undefined) set("status", p.planStatus);
    set("jira_event_at", new Date(p.eventAt ?? Date.now()).toISOString());
    set("jira_synced_at", new Date().toISOString());
    set("updated_at", new Date().toISOString());

    await this.db.query(
      `UPDATE impact_action_plans SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2`,
      params,
    );
    return true;
  }

  /** Context for the Jira issue panel: only the linked plan's data. */
  async contextForIssue(
    clubId: string,
    issueKey: string,
  ): Promise<JiraLinkContext | null> {
    const r = await this.db.query<Record<string, any>>(
      `SELECT p.id AS plan_id, p.title, p.status, p.department_key,
              p.due_on, p.jira_issue_key, p.jira_status,
              p.jira_assignee_account_id, p.jira_needs_review,
              c.id AS change_id, c.title AS change_title,
              c.change_type, c.source_entity_id, c.details,
              c.jira_coordination_key
         FROM impact_action_plans p
         JOIN impact_impact_assessments a
           ON a.id = p.assessment_id AND a.club_id = p.club_id
         JOIN impact_change_events c
           ON c.id = a.change_event_id AND c.club_id = a.club_id
        WHERE p.club_id = $1
          AND (p.jira_issue_key = $2 OR c.jira_coordination_key = $2)
        ORDER BY (p.jira_issue_key = $2) DESC, p.created_at ASC
        LIMIT 1`,
      [clubId, issueKey],
    );
    const row = r.rows[0];
    if (!row) return null;

    const sib = await this.db.query<Record<string, any>>(
      `SELECT p.jira_issue_key, p.title, p.department_key, p.status, p.jira_status
         FROM impact_action_plans p
         JOIN impact_impact_assessments a
           ON a.id = p.assessment_id AND a.club_id = p.club_id
        WHERE p.club_id = $1 AND a.change_event_id = $2
          AND p.jira_issue_key IS NOT NULL
        ORDER BY p.created_at ASC`,
      [clubId, row.change_id],
    );

    return {
      actionPlanId: row.plan_id,
      title: row.title,
      status: row.status,
      departmentKey: row.department_key ?? null,
      dueOn: day(row.due_on),
      jiraIssueKey: row.jira_issue_key,
      jiraStatus: row.jira_status ?? null,
      jiraAssigneeAccountId: row.jira_assignee_account_id ?? null,
      jiraNeedsReview: Boolean(row.jira_needs_review),
      changeEventId: row.change_id,
      changeTitle: row.change_title,
      changeType: row.change_type,
      fixtureId: row.source_entity_id ?? null,
      details: row.details ?? {},
      coordinationKey: row.jira_coordination_key ?? null,
      siblings: sib.rows
        .filter((s) => s.jira_issue_key !== row.jira_issue_key)
        .map((s) => ({
          jiraIssueKey: s.jira_issue_key,
          title: s.title,
          departmentKey: s.department_key ?? null,
          status: s.status,
          jiraStatus: s.jira_status ?? null,
        })),
    };
  }

  async listStaffMap(clubId: string) {
    const r = await this.db.query<{ department_key: string; atlassian_account_id: string }>(
      `SELECT department_key, atlassian_account_id
         FROM impact_jira_staff_map WHERE club_id = $1
        ORDER BY department_key`,
      [clubId],
    );
    return r.rows.map((x) => ({
      departmentKey: x.department_key,
      atlassianAccountId: x.atlassian_account_id,
    }));
  }

  async upsertStaffMap(
    clubId: string,
    entries: Array<{ departmentKey: string; atlassianAccountId: string }>,
  ) {
    for (const e of entries) {
      // An empty account id removes the mapping so a department can
      // fall back to unassigned Jira issues.
      if (!e.atlassianAccountId) {
        await this.db.query(
          `DELETE FROM impact_jira_staff_map
            WHERE club_id = $1 AND department_key = $2`,
          [clubId, e.departmentKey],
        );
        continue;
      }
      await this.db.query(
        `INSERT INTO impact_jira_staff_map
           (club_id, department_key, atlassian_account_id)
         VALUES ($1, $2, $3)
         ON CONFLICT (club_id, department_key)
         DO UPDATE SET atlassian_account_id = EXCLUDED.atlassian_account_id,
                       updated_at = now()`,
        [clubId, e.departmentKey, e.atlassianAccountId],
      );
    }
    return this.listStaffMap(clubId);
  }

  async listStaffInvites(clubId: string) {
    const r = await this.db.query<{
      id: string; department_key: string; invite_email: string;
      atlassian_account_id: string; created_at: string | Date;
    }>(
      `SELECT id, department_key, invite_email, atlassian_account_id, created_at
         FROM impact_jira_staff_invites
        WHERE club_id = $1 AND status = 'pending'
        ORDER BY department_key`,
      [clubId],
    );
    return r.rows.map((x) => ({
      id: x.id,
      departmentKey: x.department_key,
      inviteEmail: x.invite_email,
      atlassianAccountId: x.atlassian_account_id,
      createdAt: x.created_at,
    }));
  }

  /**
   * Creates or refreshes the pending invite for a department. The
   * caller has already resolved inviteEmail to an Atlassian account
   * id via Jira; the mapping stays inactive until the invitee
   * accepts through respondToStaffInvite.
   */
  async createStaffInvite(
    clubId: string,
    invite: {
      departmentKey: string;
      inviteEmail: string;
      atlassianAccountId: string;
      invitedBy?: string;
    },
  ) {
    const updated = await this.db.query<{ id: string }>(
      `UPDATE impact_jira_staff_invites
          SET invite_email = $3,
              atlassian_account_id = $4,
              invited_by = $5,
              updated_at = now()
        WHERE club_id = $1 AND department_key = $2 AND status = 'pending'
        RETURNING id`,
      [
        clubId,
        invite.departmentKey,
        invite.inviteEmail,
        invite.atlassianAccountId,
        invite.invitedBy ?? null,
      ],
    );
    if (!updated.rows[0]) {
      await this.db.query(
        `INSERT INTO impact_jira_staff_invites
           (club_id, department_key, invite_email, atlassian_account_id, invited_by)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          clubId,
          invite.departmentKey,
          invite.inviteEmail,
          invite.atlassianAccountId,
          invite.invitedBy ?? null,
        ],
      );
    }
    return this.listStaffInvites(clubId);
  }

  /** Admin revokes a still-pending invite; accepted/declined rows stay for audit. */
  async revokeStaffInvite(clubId: string, inviteId: string) {
    await this.db.query(
      `DELETE FROM impact_jira_staff_invites
        WHERE club_id = $1 AND id = $2 AND status = 'pending'`,
      [clubId, inviteId],
    );
    return this.listStaffInvites(clubId);
  }

  /** Pending invites addressed to one Atlassian account. */
  async listMyStaffInvites(clubId: string, accountId: string) {
    if (!accountId) return [];
    const r = await this.db.query<{
      id: string; department_key: string; invite_email: string;
      atlassian_account_id: string; created_at: string | Date;
    }>(
      `SELECT id, department_key, invite_email, atlassian_account_id, created_at
         FROM impact_jira_staff_invites
        WHERE club_id = $1 AND status = 'pending'
          AND atlassian_account_id = $2
        ORDER BY department_key`,
      [clubId, accountId],
    );
    return r.rows.map((x) => ({
      id: x.id,
      departmentKey: x.department_key,
      inviteEmail: x.invite_email,
      atlassianAccountId: x.atlassian_account_id,
      createdAt: x.created_at,
    }));
  }

  /**
   * Invitee response. Only the account the invite was addressed to
   * may answer it, and only while it is pending - a missing or
   * mismatched invite is a 404 so invite ids cannot be probed.
   * Accept activates the department mapping; decline just closes it.
   */
  async respondToStaffInvite(
    clubId: string,
    inviteId: string,
    accountId: string,
    accept: boolean,
  ) {
    const found = await this.db.query<{
      id: string; department_key: string; status: string;
      atlassian_account_id: string;
    }>(
      `SELECT id, department_key, status, atlassian_account_id
         FROM impact_jira_staff_invites
        WHERE club_id = $1 AND id = $2`,
      [clubId, inviteId],
    );
    const invite = found.rows[0];
    if (
      !invite ||
      invite.status !== "pending" ||
      invite.atlassian_account_id !== accountId
    ) {
      throw new HttpError(404, "Invitation not found");
    }

    if (!accept) {
      await this.db.query(
        `UPDATE impact_jira_staff_invites
            SET status = 'declined', responded_at = now(), updated_at = now()
          WHERE club_id = $1 AND id = $2`,
        [clubId, inviteId],
      );
      return { status: "declined" as const, departmentKey: invite.department_key };
    }

    await this.db.query(
      `INSERT INTO impact_jira_staff_map
         (club_id, department_key, atlassian_account_id)
       VALUES ($1, $2, $3)
       ON CONFLICT (club_id, department_key)
       DO UPDATE SET atlassian_account_id = EXCLUDED.atlassian_account_id,
                     updated_at = now()`,
      [clubId, invite.department_key, invite.atlassian_account_id],
    );
    await this.db.query(
      `UPDATE impact_jira_staff_invites
          SET status = 'accepted', responded_at = now(), updated_at = now()
        WHERE club_id = $1 AND id = $2`,
      [clubId, inviteId],
    );
    return { status: "accepted" as const, departmentKey: invite.department_key };
  }

  static readonly COORDINATION_LOCK_SECONDS = 120;

  /**
   * Reserve the right to create the ONE coordination issue for a
   * change event. Returns the existing key when already linked;
   * otherwise either a token (caller creates the issue) or
   * inProgress:true (another approver is mid-flight; poll again).
   */
  async beginCoordination(
    clubId: string,
    changeEventId: string,
    token: string,
    resumeToken?: string,
  ): Promise<{ key: string | null; token: string | null; inProgress: boolean }> {
    const exists = await this.db.query<{ jira_coordination_key: string | null }>(
      `SELECT jira_coordination_key FROM impact_change_events
        WHERE club_id = $1 AND id = $2`,
      [clubId, changeEventId],
    );
    if (!exists.rows[0]) throw actionPlanNotFound(changeEventId);
    if (exists.rows[0].jira_coordination_key) {
      return { key: exists.rows[0].jira_coordination_key, token: null, inProgress: false };
    }

    const got = await this.db.query(
      `UPDATE impact_change_events
          SET jira_coordination_token = $3,
              jira_coordination_started_at = now()
        WHERE club_id = $1 AND id = $2
          AND jira_coordination_key IS NULL
          AND (
            jira_coordination_started_at IS NULL
            OR jira_coordination_started_at
               < now() - make_interval(secs => $5)
            OR ($4::uuid IS NOT NULL AND jira_coordination_token = $4::uuid)
          )
        RETURNING id`,
      [clubId, changeEventId, token, resumeToken ?? null,
        JiraSyncService.COORDINATION_LOCK_SECONDS],
    );
    if (got.rows[0]) return { key: null, token, inProgress: false };

    const again = await this.db.query<{ jira_coordination_key: string | null }>(
      `SELECT jira_coordination_key FROM impact_change_events
        WHERE club_id = $1 AND id = $2`,
      [clubId, changeEventId],
    );
    const key = again.rows[0]?.jira_coordination_key ?? null;
    return { key, token: null, inProgress: key === null };
  }

  /**
   * Persist the coordination key. Only the reservation holder may
   * write it; first write wins. If another key is already stored the
   * caller created a duplicate: that is reported, never overwritten.
   */
  async linkCoordinationIssue(
    clubId: string,
    changeEventId: string,
    issueKey: string,
    token: string,
  ): Promise<{ key: string; duplicateCreated: boolean }> {
    const wrote = await this.db.query<{ jira_coordination_key: string }>(
      `UPDATE impact_change_events
          SET jira_coordination_key = $3,
              jira_coordination_token = NULL,
              jira_coordination_started_at = NULL,
              updated_at = now()
        WHERE club_id = $1 AND id = $2
          AND jira_coordination_key IS NULL
          AND jira_coordination_token = $4::uuid
        RETURNING jira_coordination_key`,
      [clubId, changeEventId, issueKey, token],
    );
    if (wrote.rows[0]) return { key: issueKey, duplicateCreated: false };

    const cur = await this.db.query<{ jira_coordination_key: string | null }>(
      `SELECT jira_coordination_key FROM impact_change_events
        WHERE club_id = $1 AND id = $2`,
      [clubId, changeEventId],
    );
    if (!cur.rows[0]) throw actionPlanNotFound(changeEventId);
    const existing = cur.rows[0].jira_coordination_key;
    if (existing) {
      return { key: existing, duplicateCreated: existing !== issueKey };
    }
    throw new HttpError(409, "Coordination reservation does not match this request");
  }

  async releaseCoordination(clubId: string, changeEventId: string, token: string) {
    await this.db.query(
      `UPDATE impact_change_events
          SET jira_coordination_token = NULL,
              jira_coordination_started_at = NULL
        WHERE club_id = $1 AND id = $2
          AND jira_coordination_key IS NULL
          AND jira_coordination_token = $3::uuid`,
      [clubId, changeEventId, token],
    );
  }
}

export async function getJiraSyncService(): Promise<JiraSyncService> {
  return new JiraSyncService(await getDatabaseClient());
}
