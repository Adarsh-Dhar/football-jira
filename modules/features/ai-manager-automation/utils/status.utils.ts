/**
 * ai-manager-automation domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// AutomationRules
export const AUTOMATION_RULES_STATUSES = [
  "draft",
  "approved",
  "enabled",
  "disabled",
] as const;
export type AutomationRulesStatus = (typeof AUTOMATION_RULES_STATUSES)[number];

export const AUTOMATION_RULES_STATUS_TRANSITIONS: Record<
  AutomationRulesStatus,
  readonly string[]
> = {
  "draft": ["approved", "enabled", "disabled"],
  "approved": ["draft", "enabled", "disabled"],
  "enabled": ["draft", "approved", "disabled"],
  "disabled": ["draft", "approved", "enabled"],
};

// ProposedActions
export const PROPOSED_ACTIONS_STATUSES = [
  "proposed",
  "approved",
  "rejected",
] as const;
export type ProposedActionsStatus = (typeof PROPOSED_ACTIONS_STATUSES)[number];

export const PROPOSED_ACTIONS_STATUS_TRANSITIONS: Record<
  ProposedActionsStatus,
  readonly string[]
> = {
  "proposed": ["approved", "rejected"],
  "approved": ["proposed", "rejected"],
  "rejected": [],
};

// WorkflowRuns
export const WORKFLOW_RUNS_STATUSES = [
  "queued",
  "running",
  "awaiting_approval",
  "completed",
  "failed",
] as const;
export type WorkflowRunsStatus = (typeof WORKFLOW_RUNS_STATUSES)[number];

export const WORKFLOW_RUNS_STATUS_TRANSITIONS: Record<
  WorkflowRunsStatus,
  readonly string[]
> = {
  "queued": ["running", "awaiting_approval", "completed", "failed"],
  "running": ["queued", "awaiting_approval", "completed", "failed"],
  "awaiting_approval": ["queued", "running", "completed", "failed"],
  "completed": [],
  "failed": [],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
