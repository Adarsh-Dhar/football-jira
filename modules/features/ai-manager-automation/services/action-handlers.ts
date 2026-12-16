// Allowlisted action handlers for the automation rule engine.
//
// An automation rule's definition may name an action type and
// params. Only handlers registered here may execute, and only
// AUTO_EXECUTABLE types run without human approval; every other
// registered type still requires an approved proposed-action.
// Anything not in the registry can never execute.
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SharedNotificationService,
  SharedTaskService,
  requestDomainApproval,
} from "../../../shared/operations/index.ts";

export interface ActionContext {
  db: SqlClient;
  clubId: string;
  /** Resolved action params (event references already substituted). */
  params: Record<string, unknown>;
  /** Provenance written onto created shared rows. */
  refs: { runId?: string; ruleId?: string; eventName?: string };
}

export type AutomationActionHandler = (
  ctx: ActionContext,
) => Promise<unknown>;

export const AUTOMATION_ACTION_TYPES = [
  "create_task",
  "send_notification",
  "request_approval",
] as const;

export type AutomationActionType =
  (typeof AUTOMATION_ACTION_TYPES)[number];

/**
 * Action types that may execute as soon as an enabled rule fires.
 * Everything else - including request_approval, which itself
 * creates a decision point - waits for a human to approve the
 * proposed action first.
 */
export const AUTO_EXECUTABLE_ACTIONS: ReadonlySet<string> = new Set([
  "create_task",
  "send_notification",
]);

function str(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() !== ""
    ? value.trim()
    : undefined;
}

const handlers: Record<string, AutomationActionHandler> = {
  /** Create a shared club task (visible on every department board). */
  async create_task({ db, clubId, params, refs }) {
    const title = str(params.title);
    if (!title) {
      throw new Error("create_task requires a 'title' param");
    }
    const tasks = new SharedTaskService(db);
    return tasks.create(clubId, {
      title,
      description: str(params.description),
      priority: str(params.priority) as never,
      assigneeUserId: str(params.assigneeUserId),
      dueOn: str(params.dueOn),
      sourceModule: "ai-automation",
      sourceRef: refs.runId ? `automation-run:${refs.runId}` : undefined,
    });
  },

  /** Deliver an in-app notification through the shared inbox. */
  async send_notification({ db, clubId, params, refs }) {
    const title = str(params.title);
    if (!title) {
      throw new Error("send_notification requires a 'title' param");
    }
    const notifications = new SharedNotificationService(db);
    return notifications.notify(clubId, {
      recipientUserId: str(params.recipientUserId),
      type: str(params.type) ?? "automation",
      title,
      body: str(params.body),
      link: str(params.link),
      channel: str(params.channel) ?? "in_app",
      sourceModule: "ai-automation",
      sourceRef: refs.runId ? `automation-run:${refs.runId}` : undefined,
    });
  },

  /**
   * Raise a shared approval for a human decision. This handler is
   * itself approval-gated: a rule may only reach it through an
   * approved proposed action, so automation can propose sign-offs
   * but never grant them.
   */
  async request_approval({ db, clubId, params, refs }) {
    const title = str(params.title);
    if (!title) {
      throw new Error("request_approval requires a 'title' param");
    }
    if (!refs.runId) {
      throw new Error("request_approval requires a workflow run id");
    }
    return requestDomainApproval(db, {
      clubId,
      title,
      description: str(params.description),
      payload: {
        automationRunId: refs.runId,
        ruleId: refs.ruleId ?? null,
        eventName: refs.eventName ?? null,
      },
      sourceModule: "ai-automation",
      sourceRef: `automation-run:${refs.runId}`,
    });
  },
};

export function getActionHandler(
  actionType: string | undefined,
): AutomationActionHandler | undefined {
  if (!actionType) return undefined;
  return handlers[actionType];
}

export function isAutoExecutable(actionType: string | undefined): boolean {
  return Boolean(actionType && AUTO_EXECUTABLE_ACTIONS.has(actionType));
}

export function isRegisteredAction(actionType: string | undefined): boolean {
  return Boolean(actionType && handlers[actionType]);
}
