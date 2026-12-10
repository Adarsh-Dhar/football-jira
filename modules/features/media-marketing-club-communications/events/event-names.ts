export const MKTG_EVENT_NAMES = {
  approvals: {
    created: "mktg.approvals.created",
    updated: "mktg.approvals.updated",
    pending: "mktg.approvals.pending",
    approved: "mktg.approvals.approved",
    rejected: "mktg.approvals.rejected",
  },
  calendarEntries: {
    created: "mktg.calendar_entries.created",
    updated: "mktg.calendar_entries.updated",
    planned: "mktg.calendar_entries.planned",
    done: "mktg.calendar_entries.done",
    cancelled: "mktg.calendar_entries.cancelled",
  },
  campaigns: {
    created: "mktg.campaigns.created",
    updated: "mktg.campaigns.updated",
    draft: "mktg.campaigns.draft",
    approved: "mktg.campaigns.approved",
    active: "mktg.campaigns.active",
    ended: "mktg.campaigns.ended",
  },
  contentItems: {
    created: "mktg.content_items.created",
    updated: "mktg.content_items.updated",
    draft: "mktg.content_items.draft",
    approved: "mktg.content_items.approved",
    published: "mktg.content_items.published",
  },
  crisisCases: {
    created: "mktg.crisis_cases.created",
    updated: "mktg.crisis_cases.updated",
    open: "mktg.crisis_cases.open",
    contained: "mktg.crisis_cases.contained",
    closed: "mktg.crisis_cases.closed",
  },
  interviews: {
    created: "mktg.interviews.created",
    updated: "mktg.interviews.updated",
    requested: "mktg.interviews.requested",
    confirmed: "mktg.interviews.confirmed",
    completed: "mktg.interviews.completed",
  },
  performanceReports: {
    created: "mktg.performance_reports.created",
    updated: "mktg.performance_reports.updated",
    requested: "mktg.performance_reports.requested",
    ready: "mktg.performance_reports.ready",
  },
  productionRequests: {
    created: "mktg.production_requests.created",
    updated: "mktg.production_requests.updated",
    requested: "mktg.production_requests.requested",
    assigned: "mktg.production_requests.assigned",
    delivered: "mktg.production_requests.delivered",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type MktgEventName =
  DeepValueOf<typeof MKTG_EVENT_NAMES>;
