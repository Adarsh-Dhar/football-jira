export const ETHICS_EVENT_NAMES = {
  acknowledgements: {
    created: "ethics.acknowledgements.created",
    updated: "ethics.acknowledgements.updated",
  },
  auditActions: {
    created: "ethics.audit_actions.created",
    updated: "ethics.audit_actions.updated",
    open: "ethics.audit_actions.open",
    in_progress: "ethics.audit_actions.in_progress",
    done: "ethics.audit_actions.done",
  },
  audits: {
    created: "ethics.audits.created",
    updated: "ethics.audits.updated",
    planned: "ethics.audits.planned",
    in_progress: "ethics.audits.in_progress",
    complete: "ethics.audits.complete",
  },
  declarations: {
    created: "ethics.declarations.created",
    updated: "ethics.declarations.updated",
    submitted: "ethics.declarations.submitted",
    under_review: "ethics.declarations.under_review",
    cleared: "ethics.declarations.cleared",
    escalated: "ethics.declarations.escalated",
  },
  giftsHospitality: {
    created: "ethics.gifts_hospitality.created",
    updated: "ethics.gifts_hospitality.updated",
    disclosed: "ethics.gifts_hospitality.disclosed",
    approved: "ethics.gifts_hospitality.approved",
    rejected: "ethics.gifts_hospitality.rejected",
  },
  integrityReports: {
    created: "ethics.integrity_reports.created",
    updated: "ethics.integrity_reports.updated",
    reported: "ethics.integrity_reports.reported",
    reviewing: "ethics.integrity_reports.reviewing",
    escalated: "ethics.integrity_reports.escalated",
    closed: "ethics.integrity_reports.closed",
  },
  investigations: {
    created: "ethics.investigations.created",
    updated: "ethics.investigations.updated",
    open: "ethics.investigations.open",
    in_progress: "ethics.investigations.in_progress",
    closed: "ethics.investigations.closed",
  },
  policies: {
    created: "ethics.policies.created",
    updated: "ethics.policies.updated",
    draft: "ethics.policies.draft",
    active: "ethics.policies.active",
    retired: "ethics.policies.retired",
  },
  safeguardingCases: {
    created: "ethics.safeguarding_cases.created",
    updated: "ethics.safeguarding_cases.updated",
    reported: "ethics.safeguarding_cases.reported",
    triaged: "ethics.safeguarding_cases.triaged",
    open: "ethics.safeguarding_cases.open",
    closed: "ethics.safeguarding_cases.closed",
  },
  trainingCompletions: {
    created: "ethics.training_completions.created",
    updated: "ethics.training_completions.updated",
  },
  trainingCourses: {
    created: "ethics.training_courses.created",
    updated: "ethics.training_courses.updated",
    draft: "ethics.training_courses.draft",
    active: "ethics.training_courses.active",
    retired: "ethics.training_courses.retired",
  },
  whistleblowingReports: {
    created: "ethics.whistleblowing_reports.created",
    updated: "ethics.whistleblowing_reports.updated",
    received: "ethics.whistleblowing_reports.received",
    triaged: "ethics.whistleblowing_reports.triaged",
    investigating: "ethics.whistleblowing_reports.investigating",
    closed: "ethics.whistleblowing_reports.closed",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type EthicsEventName =
  DeepValueOf<typeof ETHICS_EVENT_NAMES>;
