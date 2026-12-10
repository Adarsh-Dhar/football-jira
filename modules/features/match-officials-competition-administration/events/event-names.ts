export const COMP_EVENT_NAMES = {
  adminReports: {
    created: "comp.admin_reports.created",
    updated: "comp.admin_reports.updated",
    requested: "comp.admin_reports.requested",
    generated: "comp.admin_reports.generated",
  },
  appealDeadlines: {
    created: "comp.appeal_deadlines.created",
    updated: "comp.appeal_deadlines.updated",
    open: "comp.appeal_deadlines.open",
    submitted: "comp.appeal_deadlines.submitted",
    expired: "comp.appeal_deadlines.expired",
  },
  competitionRegistrations: {
    created: "comp.competition_registrations.created",
    updated: "comp.competition_registrations.updated",
    pending: "comp.competition_registrations.pending",
    submitted: "comp.competition_registrations.submitted",
    accepted: "comp.competition_registrations.accepted",
    rejected: "comp.competition_registrations.rejected",
  },
  competitionRules: {
    created: "comp.competition_rules.created",
    updated: "comp.competition_rules.updated",
    draft: "comp.competition_rules.draft",
    active: "comp.competition_rules.active",
    superseded: "comp.competition_rules.superseded",
  },
  correspondence: {
    created: "comp.correspondence.created",
    updated: "comp.correspondence.updated",
  },
  deadlines: {
    created: "comp.deadlines.created",
    updated: "comp.deadlines.updated",
    upcoming: "comp.deadlines.upcoming",
    done: "comp.deadlines.done",
    missed: "comp.deadlines.missed",
  },
  disciplinaryNotices: {
    created: "comp.disciplinary_notices.created",
    updated: "comp.disciplinary_notices.updated",
    received: "comp.disciplinary_notices.received",
    acknowledged: "comp.disciplinary_notices.acknowledged",
    appealed: "comp.disciplinary_notices.appealed",
    closed: "comp.disciplinary_notices.closed",
  },
  eligibilityChecks: {
    created: "comp.eligibility_checks.created",
    updated: "comp.eligibility_checks.updated",
    pending: "comp.eligibility_checks.pending",
    eligible: "comp.eligibility_checks.eligible",
    ineligible: "comp.eligibility_checks.ineligible",
  },
  matchDocuments: {
    created: "comp.match_documents.created",
    updated: "comp.match_documents.updated",
    draft: "comp.match_documents.draft",
    submitted: "comp.match_documents.submitted",
  },
  matchOfficials: {
    created: "comp.match_officials.created",
    updated: "comp.match_officials.updated",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type CompEventName =
  DeepValueOf<typeof COMP_EVENT_NAMES>;
