export const MDAY_EVENT_NAMES = {
  checklistItems: {
    created: "mday.checklist_items.created",
    updated: "mday.checklist_items.updated",
    open: "mday.checklist_items.open",
    done: "mday.checklist_items.done",
    blocked: "mday.checklist_items.blocked",
  },
  emergencyProcedures: {
    created: "mday.emergency_procedures.created",
    updated: "mday.emergency_procedures.updated",
    draft: "mday.emergency_procedures.draft",
    approved: "mday.emergency_procedures.approved",
    retired: "mday.emergency_procedures.retired",
  },
  incidents: {
    created: "mday.incidents.created",
    updated: "mday.incidents.updated",
    reported: "mday.incidents.reported",
    triaged: "mday.incidents.triaged",
    resolved: "mday.incidents.resolved",
  },
  matchdayPlans: {
    created: "mday.matchday_plans.created",
    updated: "mday.matchday_plans.updated",
    draft: "mday.matchday_plans.draft",
    approved: "mday.matchday_plans.approved",
    live: "mday.matchday_plans.live",
    closed: "mday.matchday_plans.closed",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type MdayEventName =
  DeepValueOf<typeof MDAY_EVENT_NAMES>;
