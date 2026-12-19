import { canTransitionActionPlan } from "./action-plan.service.ts";
import type { ActionPlanStatus } from "../types/index.ts";

export type JiraStatusCategory = "new" | "indeterminate" | "done";

/** Canonical Jira state for one issue, normalised from an event or REST. */
export interface JiraIssueState {
  key: string;
  id?: string;
  statusName?: string;
  statusCategory?: JiraStatusCategory;
  /** undefined = unknown (leave as is); null = unassigned. */
  assigneeAccountId?: string | null;
  /** undefined = unknown; null = no due date. ISO date (YYYY-MM-DD). */
  dueOn?: string | null;
  deleted?: boolean;
  /** When this state was observed in Jira (ms epoch). */
  eventAt?: number;
}

export interface PlanJiraSnapshot {
  status: string;
  jira_issue_id?: string | null;
}

export interface PlanJiraPatch {
  jiraIssueId?: string;
  jiraStatus?: string;
  jiraStatusCategory?: JiraStatusCategory;
  jiraAssigneeAccountId?: string | null;
  jiraDueOn?: string | null;
  needsReview?: boolean;
  eventAt?: number;
  /** New operational status for the plan, only when allowed. */
  planStatus?: ActionPlanStatus;
}

const CATEGORY_TO_PLAN: Record<JiraStatusCategory, ActionPlanStatus> = {
  new: "open",
  indeterminate: "in_progress",
  done: "done",
};

/**
 * Pure rule set for applying Jira state to an action plan.
 *
 * - A deleted issue only flags the plan for review; the stored key
 *   and status are kept.
 * - Jira "Done" completes the ACTION PLAN (execution status). It never
 *   signs off a department or marks a fixture ready - those live
 *   elsewhere and are not touched here.
 * - Parked ("waiting") plans are never moved by a "new" category: the
 *   park reflects a missing fixture date, not Jira's workflow.
 * - Terminal plans (done/cancelled) never move, and every move must
 *   pass canTransitionActionPlan.
 */
export function planJiraPatch(
  plan: PlanJiraSnapshot,
  state: JiraIssueState,
): PlanJiraPatch {
  if (state.deleted) return { needsReview: true };

  const patch: PlanJiraPatch = { needsReview: false };
  if (state.eventAt !== undefined) patch.eventAt = state.eventAt;
  // Jira moved a plan we already completed back out of Done: do not
  // silently reopen or ignore it - flag it for a human.
  if (
    plan.status === "done" &&
    state.statusCategory &&
    state.statusCategory !== "done"
  ) {
    patch.needsReview = true;
  }
  if (state.id) patch.jiraIssueId = state.id;
  if (state.statusName !== undefined) patch.jiraStatus = state.statusName;
  if (state.statusCategory) patch.jiraStatusCategory = state.statusCategory;
  if (state.assigneeAccountId !== undefined) {
    patch.jiraAssigneeAccountId = state.assigneeAccountId;
  }
  if (state.dueOn !== undefined) patch.jiraDueOn = state.dueOn;

  if (state.statusCategory) {
    const target = CATEGORY_TO_PLAN[state.statusCategory];
    const parked = plan.status === "waiting" && target === "open";
    if (
      !parked &&
      target !== plan.status &&
      canTransitionActionPlan(plan.status, target)
    ) {
      patch.planStatus = target;
    }
  }
  return patch;
}

/** Normalises a Jira issue (event payload or REST body) to a state. */
export function jiraStateFromIssue(
  issue: unknown,
): JiraIssueState | null {
  if (!issue || typeof issue !== "object") return null;
  const i = issue as Record<string, any>;
  const key = typeof i.key === "string" ? i.key : "";
  if (!/^[A-Z][A-Z0-9]+-\d+$/.test(key)) return null;

  const f = (i.fields ?? {}) as Record<string, any>;
  const state: JiraIssueState = { key };
  if (i.id !== undefined) state.id = String(i.id);

  if (f.status && typeof f.status === "object") {
    if (typeof f.status.name === "string") state.statusName = f.status.name;
    const cat = f.status.statusCategory?.key;
    if (cat === "new" || cat === "indeterminate" || cat === "done") {
      state.statusCategory = cat;
    }
  }
  if ("assignee" in f) {
    state.assigneeAccountId =
      f.assignee && typeof f.assignee.accountId === "string"
        ? f.assignee.accountId
        : null;
  }
  if ("duedate" in f) {
    state.dueOn =
      typeof f.duedate === "string" && f.duedate
        ? f.duedate.slice(0, 10)
        : null;
  }
  return state;
}

/** True when the payload lacks fields needed, so REST must be used. */
export function needsCanonicalFetch(state: JiraIssueState): boolean {
  return (
    state.statusCategory === undefined ||
    state.assigneeAccountId === undefined ||
    state.dueOn === undefined
  );
}

/**
 * Forge events are asynchronous, can be redelivered and can arrive out
 * of order. An event observed BEFORE the newest one already applied
 * must be dropped. Equal timestamps are applied (idempotent).
 */
export function isStaleEvent(
  storedAt: number | null | undefined,
  eventAt: number | undefined,
): boolean {
  return (
    storedAt !== null &&
    storedAt !== undefined &&
    eventAt !== undefined &&
    eventAt < storedAt
  );
}

/** Best-effort event time from a Forge payload (ms epoch) or undefined. */
export function eventTimeFromPayload(body: unknown): number | undefined {
  const b = (body ?? {}) as Record<string, any>;
  const candidates = [b.issue?.fields?.updated, b.timestamp, b.eventTime];
  for (const c of candidates) {
    if (typeof c === "number" && Number.isFinite(c)) return c;
    if (typeof c === "string") {
      const t = Date.parse(c);
      if (!Number.isNaN(t)) return t;
    }
  }
  return undefined;
}
