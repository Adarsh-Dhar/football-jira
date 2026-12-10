/**
 * staff-management-human-resources domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// Contracts
export const CONTRACTS_STATUSES = [
  "draft",
  "active",
  "ended",
] as const;
export type ContractsStatus = (typeof CONTRACTS_STATUSES)[number];

export const CONTRACTS_STATUS_TRANSITIONS: Record<
  ContractsStatus,
  readonly string[]
> = {
  "draft": ["active", "ended"],
  "active": ["draft", "ended"],
  "ended": [],
};

// DepartmentTransfers
export const DEPARTMENT_TRANSFERS_STATUSES = [
  "requested",
  "approved",
  "rejected",
  "completed",
] as const;
export type DepartmentTransfersStatus = (typeof DEPARTMENT_TRANSFERS_STATUSES)[number];

export const DEPARTMENT_TRANSFERS_STATUS_TRANSITIONS: Record<
  DepartmentTransfersStatus,
  readonly string[]
> = {
  "requested": ["approved", "rejected", "completed"],
  "approved": ["requested", "rejected", "completed"],
  "rejected": [],
  "completed": [],
};

// DisciplinaryCases
export const DISCIPLINARY_CASES_STATUSES = [
  "open",
  "hearing",
  "closed",
] as const;
export type DisciplinaryCasesStatus = (typeof DISCIPLINARY_CASES_STATUSES)[number];

export const DISCIPLINARY_CASES_STATUS_TRANSITIONS: Record<
  DisciplinaryCasesStatus,
  readonly string[]
> = {
  "open": ["hearing", "closed"],
  "hearing": ["open", "closed"],
  "closed": [],
};

// Grievances
export const GRIEVANCES_STATUSES = [
  "received",
  "under_review",
  "resolved",
  "closed",
] as const;
export type GrievancesStatus = (typeof GRIEVANCES_STATUSES)[number];

export const GRIEVANCES_STATUS_TRANSITIONS: Record<
  GrievancesStatus,
  readonly string[]
> = {
  "received": ["under_review", "resolved", "closed"],
  "under_review": ["received", "resolved", "closed"],
  "resolved": [],
  "closed": [],
};

// LeaveRequests
export const LEAVE_REQUESTS_STATUSES = [
  "requested",
  "approved",
  "rejected",
  "cancelled",
] as const;
export type LeaveRequestsStatus = (typeof LEAVE_REQUESTS_STATUSES)[number];

export const LEAVE_REQUESTS_STATUS_TRANSITIONS: Record<
  LeaveRequestsStatus,
  readonly string[]
> = {
  "requested": ["approved", "rejected", "cancelled"],
  "approved": ["requested", "rejected", "cancelled"],
  "rejected": [],
  "cancelled": [],
};

// OffboardingTasks
export const OFFBOARDING_TASKS_STATUSES = [
  "open",
  "done",
] as const;
export type OffboardingTasksStatus = (typeof OFFBOARDING_TASKS_STATUSES)[number];

export const OFFBOARDING_TASKS_STATUS_TRANSITIONS: Record<
  OffboardingTasksStatus,
  readonly string[]
> = {
  "open": ["done"],
  "done": [],
};

// OnboardingTasks
export const ONBOARDING_TASKS_STATUSES = [
  "open",
  "done",
] as const;
export type OnboardingTasksStatus = (typeof ONBOARDING_TASKS_STATUSES)[number];

export const ONBOARDING_TASKS_STATUS_TRANSITIONS: Record<
  OnboardingTasksStatus,
  readonly string[]
> = {
  "open": ["done"],
  "done": [],
};

// PerformanceReviews
export const PERFORMANCE_REVIEWS_STATUSES = [
  "scheduled",
  "held",
] as const;
export type PerformanceReviewsStatus = (typeof PERFORMANCE_REVIEWS_STATUSES)[number];

export const PERFORMANCE_REVIEWS_STATUS_TRANSITIONS: Record<
  PerformanceReviewsStatus,
  readonly string[]
> = {
  "scheduled": ["held"],
  "held": ["scheduled"],
};

// Staff
export const STAFF_STATUSES = [
  "active",
  "on_leave",
  "left",
] as const;
export type StaffStatus = (typeof STAFF_STATUSES)[number];

export const STAFF_STATUS_TRANSITIONS: Record<
  StaffStatus,
  readonly string[]
> = {
  "active": ["on_leave", "left"],
  "on_leave": ["active", "left"],
  "left": [],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
