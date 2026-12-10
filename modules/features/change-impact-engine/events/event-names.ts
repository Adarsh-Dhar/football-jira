export const IMPACT_EVENT_NAMES = {
  changeEvents: {
    detected: "impact.change_event.detected",
    analysed: "impact.change_event.analysed",
    actioned: "impact.change_event.actioned",
    closed: "impact.change_event.closed",
    ingested: "impact.change_event.ingested",
  },
  assessments: {
    created: "impact.assessment.created",
    updated: "impact.assessment.updated",
    completed: "impact.assessment.completed",
  },
  affectedModules: {
    created: "impact.affected_module.created",
    acknowledged: "impact.affected_module.acknowledged",
    resolved: "impact.affected_module.resolved",
    updated: "impact.affected_module.updated",
  },
  actionPlans: {
    created: "impact.action_plan.created",
    updated: "impact.action_plan.updated",
    statusChanged: "impact.action_plan.status_changed",
    completed: "impact.action_plan.completed",
    cancelled: "impact.action_plan.cancelled",
  },
  rules: {
    created: "impact.rule.created",
    updated: "impact.rule.updated",
    activated: "impact.rule.activated",
    disabled: "impact.rule.disabled",
    approved: "impact.rule.approved",
    rejected: "impact.rule.rejected",
    matched: "impact.rule.matched",
  },
  workflowTemplates: {
    created: "impact.workflow_template.created",
    updated: "impact.workflow_template.updated",
    activated: "impact.workflow_template.activated",
    retired: "impact.workflow_template.retired",
  },
  workflowRuns: {
    started: "impact.workflow_run.started",
    updated: "impact.workflow_run.updated",
    completed: "impact.workflow_run.completed",
    failed: "impact.workflow_run.failed",
    cancelled: "impact.workflow_run.cancelled",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type ImpactEventName =
  DeepValueOf<typeof IMPACT_EVENT_NAMES>;
