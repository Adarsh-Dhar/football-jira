export const DISC_EVENT_NAMES = {
  appeals: {
    created: "disc.appeals.created",
    updated: "disc.appeals.updated",
    submitted: "disc.appeals.submitted",
    under_review: "disc.appeals.under_review",
    upheld: "disc.appeals.upheld",
    overturned: "disc.appeals.overturned",
  },
  categories: {
    created: "disc.categories.created",
    updated: "disc.categories.updated",
    active: "disc.categories.active",
    retired: "disc.categories.retired",
  },
  exemptions: {
    created: "disc.exemptions.created",
    updated: "disc.exemptions.updated",
    requested: "disc.exemptions.requested",
    approved: "disc.exemptions.approved",
    rejected: "disc.exemptions.rejected",
  },
  fineFundEntries: {
    created: "disc.fine_fund_entries.created",
    updated: "disc.fine_fund_entries.updated",
  },
  incidents: {
    created: "disc.incidents.created",
    updated: "disc.incidents.updated",
    reported: "disc.incidents.reported",
    under_review: "disc.incidents.under_review",
    sanction_proposed: "disc.incidents.sanction_proposed",
    closed: "disc.incidents.closed",
  },
  policies: {
    created: "disc.policies.created",
    updated: "disc.policies.updated",
    draft: "disc.policies.draft",
    active: "disc.policies.active",
    retired: "disc.policies.retired",
  },
  reports: {
    created: "disc.reports.created",
    updated: "disc.reports.updated",
    requested: "disc.reports.requested",
    generated: "disc.reports.generated",
  },
  sanctionNotifications: {
    created: "disc.sanction_notifications.created",
    updated: "disc.sanction_notifications.updated",
  },
  sanctions: {
    created: "disc.sanctions.created",
    updated: "disc.sanctions.updated",
    proposed: "disc.sanctions.proposed",
    approved: "disc.sanctions.approved",
    notified: "disc.sanctions.notified",
    paid: "disc.sanctions.paid",
    disputed: "disc.sanctions.disputed",
    waived: "disc.sanctions.waived",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type DiscEventName =
  DeepValueOf<typeof DISC_EVENT_NAMES>;
