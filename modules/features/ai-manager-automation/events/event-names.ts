export const AUTOM_EVENT_NAMES = {
  automationRules: {
    created: "autom.automation_rules.created",
    updated: "autom.automation_rules.updated",
    draft: "autom.automation_rules.draft",
    approved: "autom.automation_rules.approved",
    enabled: "autom.automation_rules.enabled",
    disabled: "autom.automation_rules.disabled",
  },
  proposedActions: {
    created: "autom.proposed_actions.created",
    updated: "autom.proposed_actions.updated",
    proposed: "autom.proposed_actions.proposed",
    approved: "autom.proposed_actions.approved",
    rejected: "autom.proposed_actions.rejected",
  },
  workflowRuns: {
    created: "autom.workflow_runs.created",
    updated: "autom.workflow_runs.updated",
    queued: "autom.workflow_runs.queued",
    running: "autom.workflow_runs.running",
    awaiting_approval: "autom.workflow_runs.awaiting_approval",
    completed: "autom.workflow_runs.completed",
    failed: "autom.workflow_runs.failed",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type AutomEventName =
  DeepValueOf<typeof AUTOM_EVENT_NAMES>;
