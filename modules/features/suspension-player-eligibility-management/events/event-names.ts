export const ELIG_EVENT_NAMES = {
  cardEvents: {
    recorded: "elig.card_event.recorded",
    updated: "elig.card_event.updated",
  },
  thresholdRules: {
    created: "elig.threshold_rule.created",
    updated: "elig.threshold_rule.updated",
    approved: "elig.threshold_rule.approved",
    rejected: "elig.threshold_rule.rejected",
    superseded: "elig.threshold_rule.superseded",
  },
  suspensions: {
    created: "elig.suspension.created",
    updated: "elig.suspension.updated",
    calculated: "elig.suspension.calculated",
    activated: "elig.suspension.activated",
    served: "elig.suspension.served",
    overturned: "elig.suspension.overturned",
  },
  suspensionMatches: {
    created: "elig.suspension_match.created",
    updated: "elig.suspension_match.updated",
    served: "elig.suspension_match.served",
  },
  appeals: {
    created: "elig.appeal.created",
    updated: "elig.appeal.updated",
    upheld: "elig.appeal.upheld",
    rejected: "elig.appeal.rejected",
  },
  eligibilityChecks: {
    created: "elig.eligibility_check.created",
    updated: "elig.eligibility_check.updated",
    completed: "elig.eligibility_check.completed",
  },
  internalRestrictions: {
    created: "elig.internal_restriction.created",
    updated: "elig.internal_restriction.updated",
    approved: "elig.internal_restriction.approved",
    rejected: "elig.internal_restriction.rejected",
    lifted: "elig.internal_restriction.lifted",
  },
  squadAlerts: {
    created: "elig.squad_alert.created",
    updated: "elig.squad_alert.updated",
    acknowledged: "elig.squad_alert.acknowledged",
    resolved: "elig.squad_alert.resolved",
  },
  reports: {
    created: "elig.report.created",
    updated: "elig.report.updated",
    generated: "elig.report.generated",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type EligEventName =
  DeepValueOf<typeof ELIG_EVENT_NAMES>;
