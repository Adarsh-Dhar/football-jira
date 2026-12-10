export const SEC_EVENT_NAMES = {
  accessPasses: {
    created: "sec.access_passes.created",
    updated: "sec.access_passes.updated",
    requested: "sec.access_passes.requested",
    approved: "sec.access_passes.approved",
    revoked: "sec.access_passes.revoked",
  },
  incidents: {
    created: "sec.incidents.created",
    updated: "sec.incidents.updated",
    reported: "sec.incidents.reported",
    investigating: "sec.incidents.investigating",
    closed: "sec.incidents.closed",
  },
  inspections: {
    created: "sec.inspections.created",
    updated: "sec.inspections.updated",
    scheduled: "sec.inspections.scheduled",
    passed: "sec.inspections.passed",
    failed: "sec.inspections.failed",
  },
  procedures: {
    created: "sec.procedures.created",
    updated: "sec.procedures.updated",
    draft: "sec.procedures.draft",
    approved: "sec.procedures.approved",
    retired: "sec.procedures.retired",
  },
  risks: {
    created: "sec.risks.created",
    updated: "sec.risks.updated",
    open: "sec.risks.open",
    mitigated: "sec.risks.mitigated",
    closed: "sec.risks.closed",
  },
  securityPlans: {
    created: "sec.security_plans.created",
    updated: "sec.security_plans.updated",
    draft: "sec.security_plans.draft",
    approved: "sec.security_plans.approved",
  },
  visitors: {
    created: "sec.visitors.created",
    updated: "sec.visitors.updated",
    expected: "sec.visitors.expected",
    checked_in: "sec.visitors.checked_in",
    checked_out: "sec.visitors.checked_out",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type SecEventName =
  DeepValueOf<typeof SEC_EVENT_NAMES>;
