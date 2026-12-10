export const HR_EVENT_NAMES = {
  contracts: {
    created: "hr.contracts.created",
    updated: "hr.contracts.updated",
    draft: "hr.contracts.draft",
    active: "hr.contracts.active",
    ended: "hr.contracts.ended",
  },
  departmentTransfers: {
    created: "hr.department_transfers.created",
    updated: "hr.department_transfers.updated",
    requested: "hr.department_transfers.requested",
    approved: "hr.department_transfers.approved",
    rejected: "hr.department_transfers.rejected",
    completed: "hr.department_transfers.completed",
  },
  disciplinaryCases: {
    created: "hr.disciplinary_cases.created",
    updated: "hr.disciplinary_cases.updated",
    open: "hr.disciplinary_cases.open",
    hearing: "hr.disciplinary_cases.hearing",
    closed: "hr.disciplinary_cases.closed",
  },
  documents: {
    created: "hr.documents.created",
    updated: "hr.documents.updated",
  },
  feedback: {
    created: "hr.feedback.created",
    updated: "hr.feedback.updated",
  },
  grievances: {
    created: "hr.grievances.created",
    updated: "hr.grievances.updated",
    received: "hr.grievances.received",
    under_review: "hr.grievances.under_review",
    resolved: "hr.grievances.resolved",
    closed: "hr.grievances.closed",
  },
  leaveRequests: {
    created: "hr.leave_requests.created",
    updated: "hr.leave_requests.updated",
    requested: "hr.leave_requests.requested",
    approved: "hr.leave_requests.approved",
    rejected: "hr.leave_requests.rejected",
    cancelled: "hr.leave_requests.cancelled",
  },
  offboardingTasks: {
    created: "hr.offboarding_tasks.created",
    updated: "hr.offboarding_tasks.updated",
    open: "hr.offboarding_tasks.open",
    done: "hr.offboarding_tasks.done",
  },
  onboardingTasks: {
    created: "hr.onboarding_tasks.created",
    updated: "hr.onboarding_tasks.updated",
    open: "hr.onboarding_tasks.open",
    done: "hr.onboarding_tasks.done",
  },
  performanceReviews: {
    created: "hr.performance_reviews.created",
    updated: "hr.performance_reviews.updated",
    scheduled: "hr.performance_reviews.scheduled",
    held: "hr.performance_reviews.held",
  },
  shifts: {
    created: "hr.shifts.created",
    updated: "hr.shifts.updated",
  },
  staff: {
    created: "hr.staff.created",
    updated: "hr.staff.updated",
    active: "hr.staff.active",
    on_leave: "hr.staff.on_leave",
    left: "hr.staff.left",
  },
  trainingRecords: {
    created: "hr.training_records.created",
    updated: "hr.training_records.updated",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type HrEventName =
  DeepValueOf<typeof HR_EVENT_NAMES>;
